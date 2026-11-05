import { clienteDeLectura } from "@/lib/demo";
import { exigir } from "@/lib/lectura";

// Consultas del área Operaciones.
//
// Todas leen con la sesión de la persona, así que la RLS es la que decide.
// Si su mail no está en `emails_autorizados`, estas funciones devuelven
// listas vacías: no hace falta chequear permisos acá además. Una consulta que
// FALLA, en cambio, corta la pantalla (`exigir`, en `lectura.ts`).

export type Marca = { id: string; slug: string; name: string };
export type Local = {
  id: string;
  slug: string;
  name: string;
  city: string | null;
  brand_id: string;
  google_place_id: string | null;
  audit_sheet_label: string | null;
  marca: string;
};

export async function getMarcasYLocales(): Promise<{ marcas: Marca[]; locales: Local[] }> {
  const supabase = await clienteDeLectura();
  const [resMarcas, resLocales] = await Promise.all([
    supabase.from("brands").select("id, slug, name").order("name"),
    supabase
      .from("locations")
      .select("id, slug, name, city, brand_id, google_place_id, audit_sheet_label, brands(name)")
      .eq("activo", true)
      .order("name"),
  ]);
  const marcas = exigir(resMarcas, "brands");
  const locales = exigir(resLocales, "locations");

  return {
    marcas,
    locales: locales.map((l) => ({
      ...l,
      marca: (l.brands as unknown as { name: string } | null)?.name ?? "",
    })) as Local[],
  };
}

/**
 * Los locales que dejaron de operar, solo para nombrar sus filas del histórico.
 *
 * `getMarcasYLocales` trae solo los activos y así tiene que seguir: de ahí salen
 * los filtros y los promedios de marca, donde un local cerrado no va.
 */
export async function getLocalesCerrados(): Promise<{ id: string; name: string }[]> {
  const supabase = await clienteDeLectura();
  return exigir(
    await supabase.from("locations").select("id, name").eq("activo", false),
    "locations cerrados",
  );
}

export type ResenaFila = {
  id: string;
  location_id: string | null;
  author: string | null;
  review_date: string | null;
  rating: number | null;
  text: string | null;
};

export async function getResenas(limite = 200): Promise<ResenaFila[]> {
  const supabase = await clienteDeLectura();
  return exigir(
    await supabase
      .from("reviews")
      .select("id, location_id, author, review_date, rating, text")
      .order("review_date", { ascending: false })
      .limit(limite),
    "reviews",
  );
}

export type SnapshotFila = {
  location_id: string;
  scraped_on: string;
  reviews_count: number | null;
  total_score: number | null;
};

/** Última foto del acumulado de Google por local. */
export async function getUltimosSnapshots(): Promise<Map<string, SnapshotFila>> {
  const supabase = await clienteDeLectura();
  const data = exigir(
    await supabase
      .from("review_snapshots")
      .select("location_id, scraped_on, reviews_count, total_score")
      .order("scraped_on", { ascending: false }),
    "review_snapshots",
  );

  const porLocal = new Map<string, SnapshotFila>();
  for (const fila of data) {
    if (!porLocal.has(fila.location_id)) porLocal.set(fila.location_id, fila);
  }
  return porLocal;
}

export type VisitaFila = {
  id: string;
  location_id: string | null;
  visit_date: string | null;
  evaluator: string | null;
  experience_type: "take_away" | "delivery";
  score_pct: number | null;
  classification: string | null;
  sections: Record<string, number> | null;
  needs_review: boolean;
  /** Lo que escribió el mystery shopper. Null en las visitas anteriores al 10/09/2026. */
  observaciones: string | null;
  lo_mejor: string | null;
  a_mejorar: string | null;
};

export async function getVisitas(): Promise<VisitaFila[]> {
  const supabase = await clienteDeLectura();
  const data = exigir(
    await supabase
      .from("mystery_shopper_visits")
      .select(
        "id, location_id, visit_date, evaluator, experience_type, score_pct, classification, sections, needs_review, observaciones, lo_mejor, a_mejorar",
      )
      .order("visit_date", { ascending: false }),
    "mystery_shopper_visits",
  );
  return data as VisitaFila[];
}

/** El desglose por dimensión que trae la tabla de resultados de la planilla. */
export type DimensionAuditoria = {
  letra: string;
  /**
   * Llave para comparar meses (C18): la letra no sirve porque Luuma tiene 7
   * categorías y no 9. Falta en las auditorías anteriores a agosto 2026.
   */
  codigo?: string | null;
  nombre: string;
  peso_pct: number | null;
  pct: number | null;
};

export type AuditoriaFila = {
  id: string;
  location_id: string | null;
  audit_date: string;
  auditor: string | null;
  score_pct: number | null;
  /** Vacío en las auditorías guardadas antes del 09/09/2026. */
  categories: DimensionAuditoria[] | null;
  source_sheet: string | null;
};

export async function getAuditorias(): Promise<AuditoriaFila[]> {
  const supabase = await clienteDeLectura();
  return exigir(
    await supabase
      .from("audits")
      .select("id, location_id, audit_date, auditor, score_pct, categories, source_sheet")
      .order("audit_date", { ascending: false }),
    "audits",
  );
}

/**
 * Promedio que EXCLUYE las visitas marcadas para revisar.
 *
 * Una visita con `needs_review` tiene el puntaje mal calculado en la propia
 * planilla (su motor no encontró una respuesta en la tabla de puntajes).
 * Se muestra en el listado, para que se vea que la visita existió, pero no
 * entra a ningún promedio: un número mal calculado ensucia la lectura de
 * todo el local.
 */
export function promedioValido(visitas: VisitaFila[]): number | null {
  const validas = visitas.filter((v) => !v.needs_review && v.score_pct !== null);
  if (!validas.length) return null;
  return validas.reduce((a, v) => a + (v.score_pct ?? 0), 0) / validas.length;
}

export function promedioResenas(resenas: ResenaFila[]): number | null {
  const conPuntaje = resenas.filter((r) => r.rating !== null);
  if (!conPuntaje.length) return null;
  return conPuntaje.reduce((a, r) => a + (r.rating ?? 0), 0) / conPuntaje.length;
}
