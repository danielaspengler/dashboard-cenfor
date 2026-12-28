import { clienteDeLectura } from "@/lib/demo";
import { exigir } from "@/lib/lectura";
import { pesos, pesosCortos } from "@/lib/economico";
import type { NivelSemaforo } from "@/lib/marca";

// ─────────────────────────────────────────────────────────────────────────
// INDICADORES POR ÁREA
//
// El catálogo (`indicator_defs`) y los valores (vista `indicadores`) los carga
// y los calcula la base: referencia, límite y semáforo vienen resueltos. Acá
// solo se agrupan en series y se escriben con su unidad. Si un color no
// convence, se corrige el límite en la base, no en el código.
//
// EL MES EN CURSO NO ES UN MES. Las ventas de diciembre al día 28 contra las
// de noviembre entero dan una caída que no existe. Por eso el último dato es
// el último mes CERRADO, y si se elige el mes en curso, los indicadores que se
// comparan contra su media van sin color.
// ─────────────────────────────────────────────────────────────────────────

export type Definicion = {
  clave: string;
  nombre: string;
  alcance: string;
  unidad: string;
  mejor_si_baja: boolean;
  informativo: boolean;
  limite_tipo: string;
  limite_verde: number | null;
  limite_ambar: number | null;
  area: string;
  areaSlug: string;
};

type FilaIndicador = {
  clave: string;
  local: string | null;
  marca: string | null;
  etiqueta: string | null;
  periodo: string;
  valor: number;
  semaforo: string;
};

export type Punto = { mes: string; valor: number; semaforo: NivelSemaforo };
export type SerieIndicador = { nombre: string; puntos: Punto[] };
export type IndicadorConSeries = { def: Definicion; series: SerieIndicador[] };

export const ULTIMO_DATO = "ultimo";
const PAGINA = 1000;

/** El mes calendario de hoy en Córdoba, "YYYY-MM". El servidor corre en UTC. */
export function mesEnCurso(): string {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Cordoba",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());
  const de = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? "";
  return `${de("year")}-${de("month")}`;
}

/** PostgREST corta en mil filas sin avisar: se pide de a páginas, en un orden sin empates. */
async function leerFilas(): Promise<FilaIndicador[]> {
  const supabase = await clienteDeLectura();
  const filas: FilaIndicador[] = [];
  for (let desde = 0; ; desde += PAGINA) {
    const pagina = exigir(
      await supabase
        .from("indicadores")
        .select("clave, local, marca, etiqueta, periodo, valor, semaforo")
        .order("clave")
        .order("periodo")
        .order("local")
        .order("marca")
        .order("etiqueta")
        .range(desde, desde + PAGINA - 1),
      "indicadores",
    ) as FilaIndicador[];
    filas.push(...pagina);
    if (pagina.length < PAGINA) return filas;
  }
}

async function leerDefiniciones(): Promise<Definicion[]> {
  const supabase = await clienteDeLectura();
  const defs = exigir(
    await supabase
      .from("indicator_defs")
      .select(
        "clave, nombre, alcance, unidad, mejor_si_baja, informativo, limite_tipo, limite_verde, limite_ambar, areas(name, slug)",
      )
      .eq("activo", true)
      .order("orden"),
    "indicator_defs",
  );
  return defs.map(({ areas, ...d }) => {
    const area = areas as unknown as { name: string; slug: string } | null;
    return { ...d, area: area?.name ?? "Sin área", areaSlug: area?.slug ?? "sin-area" };
  }) as Definicion[];
}

const NOMBRES_CANAL: Record<string, string> = {
  rappi: "Rappi",
  uber: "Uber Eats",
  pedidos_ya: "PedidosYa",
  DELIVERY: "Delivery",
  TAKEAWAY: "Take away",
};
const ETIQUETAS_MUDAS = ["total", "USD"];

/** El nombre de una serie: local, marca y etiqueta, sin repetir lo que ya se dijo. */
function nombreDeSerie(f: FilaIndicador): string {
  const base = f.local ?? f.marca;
  const etiqueta = f.etiqueta ? (NOMBRES_CANAL[f.etiqueta] ?? f.etiqueta) : null;
  if (!etiqueta || (base && ETIQUETAS_MUDAS.includes(etiqueta))) return base ?? "Total CENFOR";
  if (!base || etiqueta.startsWith(base)) return etiqueta;
  if (base.endsWith(etiqueta)) return base;
  return `${base} · ${etiqueta}`;
}

function semaforoDe(f: FilaIndicador, def: Definicion, enCurso: string): NivelSemaforo {
  if (def.limite_tipo === "media" && f.periodo.slice(0, 7) === enCurso) return "sin";
  return f.semaforo === "verde" || f.semaforo === "ambar" || f.semaforo === "rojo" ? f.semaforo : "sin";
}

/**
 * Las filas de un indicador, agrupadas en series.
 *
 * Si ningún mes tiene más de una fila, es UNA serie aunque la etiqueta cambie:
 * «9 personas evaluadas» y «6 personas evaluadas» son dos meses de lo mismo.
 */
export function agruparEnSeries(def: Definicion, filas: FilaIndicador[], enCurso: string): SerieIndicador[] {
  const unaSola = new Set(filas.map((f) => f.periodo)).size === filas.length;
  const ultimaFila = filas.at(-1);
  const nombreUnico = ultimaFila && (ultimaFila.local ?? ultimaFila.marca ?? def.alcance);
  const series = new Map<string, Punto[]>();
  for (const f of filas) {
    const nombre = unaSola && nombreUnico ? nombreUnico : nombreDeSerie(f);
    const punto = { mes: f.periodo.slice(0, 7), valor: Number(f.valor), semaforo: semaforoDe(f, def, enCurso) };
    series.set(nombre, [...(series.get(nombre) ?? []), punto]);
  }
  return [...series]
    .map(([nombre, puntos]) => ({ nombre, puntos }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

export async function getIndicadores(): Promise<IndicadorConSeries[]> {
  const [defs, filas] = await Promise.all([leerDefiniciones(), leerFilas()]);
  const enCurso = mesEnCurso();
  return defs.map((def) => ({
    def,
    series: agruparEnSeries(def, filas.filter((f) => f.clave === def.clave), enCurso),
  }));
}

/** Los meses con algún dato, del más nuevo al más viejo. */
export function mesesDe(indicadores: IndicadorConSeries[]): string[] {
  const meses = indicadores.flatMap((i) => i.series.flatMap((s) => s.puntos.map((p) => p.mes)));
  return [...new Set(meses)].sort().reverse();
}

/** Todos los meses entre el primero y el último: un mes sin medir es un hueco, no se saltea. */
export function mesesCorridos(series: SerieIndicador[]): string[] {
  const conDato = series.flatMap((s) => s.puntos.map((p) => p.mes)).sort();
  const ultimo = conDato.at(-1);
  if (!ultimo) return [];
  const meses: string[] = [];
  let [anio, mes] = conDato[0].split("-").map(Number);
  for (let actual = conDato[0]; actual <= ultimo; ) {
    meses.push(actual);
    [anio, mes] = mes === 12 ? [anio + 1, 1] : [anio, mes + 1];
    actual = `${anio}-${String(mes).padStart(2, "0")}`;
  }
  return meses;
}

export type Lectura = { actual: Punto | null; previo: Punto | null };

/** El punto que se muestra y el dato anterior de la misma serie. */
export function leerSerie(serie: SerieIndicador, mes: string, enCurso: string): Lectura {
  const i =
    mes === ULTIMO_DATO
      ? serie.puntos.findLastIndex((p) => p.mes < enCurso)
      : serie.puntos.findIndex((p) => p.mes === mes);
  return { actual: serie.puntos[i] ?? null, previo: i > 0 ? serie.puntos[i - 1] : null };
}

const numero = (v: number, max: number, min = 0) =>
  new Intl.NumberFormat("es-AR", { minimumFractionDigits: min, maximumFractionDigits: max }).format(v);

/** Un valor escrito con su unidad. `corto` abrevia los pesos para que entren en un gráfico. */
export function escribir(valor: number, unidad: string, corto = false): string {
  if (unidad.startsWith("%")) return `${numero(valor, 1, 1)}%`;
  if (unidad === "ARS") return (corto ? pesosCortos(valor) : pesos(valor)) ?? "";
  if (unidad === "USD") return `US$ ${Math.abs(valor) < 0.1 ? numero(valor, 4) : numero(valor, 2, 2)}`;
  if (unidad === "1 a 5") return numero(valor, 2, 2);
  return numero(valor, Math.abs(valor) < 1000 ? 1 : 0);
}

/** La unidad que el número solo no dice. */
export function unidadVisible(unidad: string): string | null {
  return ["%", "ARS", "USD"].includes(unidad) ? null : unidad;
}

/** Cuánto cambió: en puntos si es una tasa o un puntaje, en porcentaje si es una cantidad. */
export function cambio({ actual, previo }: Lectura, unidad: string) {
  if (!actual || !previo) return null;
  const resta = actual.valor - previo.valor;
  if (unidad.startsWith("%")) return { signo: resta, texto: `${numero(Math.abs(resta), 1, 1)} pts` };
  if (unidad === "1 a 5" || unidad === "auditorias" || previo.valor === 0)
    return { signo: resta, texto: numero(Math.abs(resta), 2) };
  const pct = (resta / Math.abs(previo.valor)) * 100;
  return { signo: pct, texto: `${numero(Math.abs(pct), 1, 1)}%` };
}

/** El criterio del semáforo, en palabras. */
export function criterio(def: Definicion): string {
  if (def.limite_tipo === "media") return "Se compara con su propia media";
  if (def.limite_tipo !== "fijo" || def.limite_verde === null) return "Informativo, sin límite";
  const verde = escribir(def.limite_verde, def.unidad);
  return def.mejor_si_baja ? `Verde hasta ${verde}` : `Verde desde ${verde}`;
}
