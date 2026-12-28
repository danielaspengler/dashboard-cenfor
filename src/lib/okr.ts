import { clienteDeLectura } from "@/lib/demo";
import { exigir } from "@/lib/lectura";
import { escribir } from "@/lib/indicadores";
import type { NivelSemaforo } from "@/lib/marca";

// ─────────────────────────────────────────────────────────────────────────
// OKR DEL CICLO
//
// Todo sale resuelto de dos vistas: `okr_tablero` (cada KR con su valor, su
// meta y su semáforo) y `okr_avance_tareas` (cuántas tareas y en qué estado).
// Los objetivos con `es_okr` en false —seguimiento, semanales, el diseño del
// ciclo que viene— quedan afuera: no son del OKR y moverían el avance.
//
// Las tareas descartadas no cuentan: el avance es sobre las VIGENTES.
// ─────────────────────────────────────────────────────────────────────────

export type Tareas = {
  completadas: number;
  en_proceso: number;
  pendientes: number;
  vigentes: number;
  vencidas: number;
  descartadas: number;
};

type FilaTablero = {
  objetivo: string;
  objetivo_nombre: string;
  kr: string;
  kr_nombre: string;
  tipo: "indicador" | "hito" | "conteo";
  meta_valor: number | null;
  meta_unidad: string | null;
  acumula: boolean;
  valor: number | null;
  periodo: string | null;
  pct_meta: number | null;
  semaforo_okr: string;
};

type FilaAvance = Tareas & { kr: string };

export type KeyResult = {
  clave: string;
  nombre: string;
  tipo: FilaTablero["tipo"];
  /** «82,5% de 85,0%» o «1 de 4 tareas». */
  medicion: string;
  mes: string | null;
  acumula: boolean;
  /** Avance contra la meta, en %. `null` es sin medir, no cero. */
  pct: number | null;
  semaforo: NivelSemaforo;
};

export type Objetivo = { numero: string; nombre: string; krs: KeyResult[]; tareas: Tareas };
export type Ciclo = { nombre: string; fin: string };
export type Tablero = { ciclo: Ciclo | null; objetivos: Objetivo[]; tareas: Tareas; masVieja: string | null };

const SEMAFOROS: Record<string, NivelSemaforo> = {
  verde: "verde",
  amarillo: "ambar",
  ambar: "ambar",
  rojo: "rojo",
};

export function sumarTareas(filas: Tareas[]): Tareas {
  const total = (campo: keyof Tareas) => filas.reduce((t, f) => t + f[campo], 0);
  return {
    completadas: total("completadas"),
    en_proceso: total("en_proceso"),
    pendientes: total("pendientes"),
    vigentes: total("vigentes"),
    vencidas: total("vencidas"),
    descartadas: total("descartadas"),
  };
}

function medicion(f: FilaTablero, t: Tareas | undefined): string {
  if (f.tipo === "hito") return t ? `${t.completadas} de ${t.vigentes} tareas` : "sin tareas";
  if (f.valor === null || f.meta_valor === null) return "sin dato";
  const unidad = f.meta_unidad ?? "";
  const meta = escribir(f.meta_valor, unidad);
  const cola = unidad.startsWith("%") || unidad === "1 a 5" ? "" : ` ${unidad}`;
  return `${escribir(f.valor, unidad)} de ${meta}${cola}`;
}

function aKeyResult(f: FilaTablero, t: Tareas | undefined): KeyResult {
  return {
    clave: f.kr.replace(/^KR\s*/, ""),
    nombre: f.kr_nombre,
    tipo: f.tipo,
    medicion: medicion(f, t),
    mes: f.periodo?.slice(0, 7) ?? null,
    acumula: f.acumula,
    pct: f.pct_meta,
    semaforo: SEMAFOROS[f.semaforo_okr] ?? "sin",
  };
}

export async function getTablero(): Promise<Tablero> {
  const supabase = await clienteDeLectura();
  const ciclos = exigir(
    await supabase.from("okr_ciclos").select("clave, nombre, periodo_fin").eq("activo", true).limit(1),
    "okr_ciclos",
  );
  const activo = ciclos[0];
  const vacias = sumarTareas([]);
  if (!activo) return { ciclo: null, objetivos: [], tareas: vacias, masVieja: null };

  const [resKrs, resAvance, resVencidas] = await Promise.all([
    supabase
      .from("okr_tablero")
      .select("objetivo, objetivo_nombre, kr, kr_nombre, tipo, meta_valor, meta_unidad, acumula, valor, periodo, pct_meta, semaforo_okr")
      .eq("es_okr", true)
      .eq("ciclo", activo.clave)
      .order("kr"),
    supabase
      .from("okr_avance_tareas")
      .select("kr, completadas, en_proceso, pendientes, vigentes, vencidas, descartadas")
      .eq("es_okr", true),
    supabase
      .from("okr_tareas_estado")
      .select("fecha_limite")
      .eq("es_okr", true)
      .eq("vista", "vencida")
      .order("fecha_limite")
      .limit(1),
  ]);
  const krs = exigir(resKrs, "okr_tablero") as FilaTablero[];
  const avance = new Map((exigir(resAvance, "okr_avance_tareas") as FilaAvance[]).map((a) => [a.kr, a]));

  const objetivos = [...new Set(krs.map((k) => k.objetivo))].sort().map((o) => {
    const propios = krs.filter((k) => k.objetivo === o);
    return {
      numero: o.replace(/^O/, ""),
      nombre: propios[0].objetivo_nombre,
      krs: propios.map((k) => aKeyResult(k, avance.get(k.kr))),
      tareas: sumarTareas(propios.flatMap((k) => avance.get(k.kr) ?? [])),
    };
  });
  return {
    ciclo: { nombre: activo.nombre, fin: activo.periodo_fin },
    objetivos,
    tareas: sumarTareas(objetivos.map((o) => o.tareas)),
    masVieja: exigir(resVencidas, "okr_tareas_estado")[0]?.fecha_limite ?? null,
  };
}
