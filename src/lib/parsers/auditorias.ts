import { aFechaISO, aPorcentaje, normalizar, type ResultadoSync } from "./comunes";

// FUENTE: planilla "Auditoria puntajes" (C18).
//
// DISEÑO NUEVO (desde septiembre 2026): una pestaña por auditoría, con nombre
// "Local DD-MM-AAAA" ("Urca 20-09-2026"), columnas B a E. La planilla dejó de
// ser una plantilla que se pisa: es un registro, y cada auditoría nueva entra
// sola.
//
// Las pestañas del diseño anterior ("Nueva Cba", "Gral Paz", "Check Luuma"…)
// guardan solo agosto 2026, que ya está en la base. Por decisión de Daniela
// (05/11/2026) el sync ya no las lee. "Check list" es la plantilla en blanco:
// no cumple el patrón y queda afuera sola.
//
// Dentro de cada pestaña:
// - El encabezado (B3:C8) se ubica por la etiqueta de la columna B.
// - Secciones, fotos y «TABLA DE RESULTADOS» cambian de fila en cada pestaña:
//   se buscan por texto.
// - No se asume cantidad de categorías ni letras: Luuma tiene 7 y no 9, y su
//   «D)» es Cocina. La categoría se identifica por su título.
// - El puntaje se LEE de C8. La planilla ya resolvió NM (50% del ítem) y NA
//   (no cuenta); recalcularlo acá duplicaría esa regla.
//
// Este módulo no conoce la base: devuelve el texto del local y el sync lo
// resuelve contra `locations` y arma la clave.

const TITULO_NUEVO = /^(.+) (\d{2})-(\d{2})-(\d{4})$/;

/** Se pide B:E de cada pestaña. La más larga relevada llega a la fila 184. */
const RANGO = "B1:E400";

// Columnas dentro del rango pedido (B = 0).
const COL = { etiqueta: 0, valor: 1, peso: 1, alcanzado: 2, global: 3 };

const ETIQUETAS = {
  local: "local",
  franquiciado: "franquiciado",
  auditor: "auditor",
  fecha: "fecha",
  puntaje: "puntaje final obtenido",
};

/** Diferencia tolerada entre C8 y el resultado global de la tabla, en puntos. */
const TOLERANCIA_PUNTAJE = 0.01;

/**
 * Equivalencias de categoría, por título normalizado.
 *
 * `codigo` es la llave para comparar meses: agosto se guardó con nombres
 * cortos y el diseño nuevo trae títulos largos. "Mostrador y atención" es solo
 * de Luuma y no equivale a Mostrador ni a Atención.
 */
const CATEGORIAS: Record<string, { codigo: string; nombre: string }> = {
  "inicio de la auditoria - formalidades": { codigo: "formalidades", nombre: "Formalidades" },
  "revision de la fachada y vidriera del local": { codigo: "fachada", nombre: "Fachada y vidriera" },
  mostrador: { codigo: "mostrador", nombre: "Mostrador" },
  "atencion al cliente": { codigo: "atencion", nombre: "Atención al cliente" },
  "mostrador y atencion al cliente": { codigo: "mostrador_atencion", nombre: "Mostrador y atención" },
  "sector de caja": { codigo: "caja", nombre: "Sector de caja" },
  cocina: { codigo: "cocina", nombre: "Cocina" },
  "revision de los productos y stocks disponibles": { codigo: "stocks", nombre: "Stocks disponibles" },
  "cumplimiento de elementos de seguridad": { codigo: "seguridad", nombre: "Elementos de seguridad" },
  "calificacion final del auditor": { codigo: "calificacion", nombre: "Calif. final auditor" },
};

/** Respuestas que la planilla admite. Los números (preguntas de 0 a 5) también valen. */
const RESPUESTAS_VALIDAS = new Set([
  "si", "no", "nm", "na", "excelente", "muy bueno", "bueno", "regular", "malo",
]);

/**
 * Nombre oficial de auditores y franquiciados, por variante normalizada.
 *
 * Confirmados por Daniela el 05/11/2026. Las planillas van a tener listas
 * desplegables desde ahora; esto cubre las pestañas que ya se cargaron a mano
 * ("Juli", "Julian Bertona"). Un nombre que no esté acá se guarda tal cual.
 */
const NOMBRES_OFICIALES: Record<string, string> = {
  julieta: "Julieta",
  juli: "Julieta",
  "julian bertona": "Julián Bertona",
};

/** El nombre oficial si es una variante conocida; si no, el texto tal cual. */
export function nombreOficial(t: string): string {
  return NOMBRES_OFICIALES[normalizar(t)] ?? t;
}

/** Textos que aparecen en FRANQUICIADO y no son un nombre. */
const NO_ES_NOMBRE = [/no me acuerdo/, /\bno se\b/, /sin dato/, /desconocid/, /^n\/?a$/, /^s\/?d$/];

export type Dimension = {
  /** La letra que la planilla le pone al bloque: A, B, C… */
  letra: string;
  /** Llave estable para comparar meses. null si el título no está en la tabla de equivalencias. */
  codigo: string | null;
  nombre: string;
  /** El título tal como lo escribe la planilla. */
  titulo?: string;
  /** Cuánto pesa en el puntaje final, en porcentaje. */
  peso_pct: number | null;
  /** Cuánto alcanzó el local, en porcentaje. */
  pct: number | null;
};

export type AuditoriaCruda = {
  /** Texto con el que la planilla nombra al local (C3, o la pestaña sin la fecha). */
  audit_sheet_label: string;
  audit_date: string;
  auditor: string | null;
  franchisee: string | null;
  score_pct: number;
  /** El desglose por categoría. Vacío si la pestaña no trae la tabla. */
  categories: Dimension[];
  needs_review: boolean;
  review_notes: string[];
  source_sheet: string;
};

/** Pestaña del diseño nuevo: "Local DD-MM-AAAA". */
export function esPestañaDeAuditoria(titulo: string): boolean {
  return TITULO_NUEVO.test(titulo);
}

/** Rangos a pedir por pestaña, para traer todo en una sola llamada. */
export function rangosDe(titulo: string): string[] {
  return [`'${titulo}'!${RANGO}`];
}

const texto = (v: unknown) => String(v ?? "").trim();
const vacia = (fila: unknown[] | undefined) => !fila || fila.every((c) => !texto(c));

/** El valor de la columna C en la fila cuya columna B dice `etiqueta`. */
function campo(bloque: unknown[][], etiqueta: string): unknown {
  // Solo las primeras filas: más abajo "AUDITOR" aparece dentro de
  // «I) CALIFICACIÓN FINAL DEL AUDITOR».
  for (const fila of bloque.slice(0, 15)) {
    if (normalizar(texto(fila?.[COL.etiqueta])) === etiqueta) return fila?.[COL.valor];
  }
  return undefined;
}

function partesDelTitulo(titulo: string): { local: string; fecha: string } | null {
  const m = titulo.match(TITULO_NUEVO);
  if (!m) return null;
  const [, local, d, mes, anio] = m;
  return { local: local.trim(), fecha: `${anio}-${mes}-${d}` };
}

/** null si está vacío, es ".", no tiene letras o es una frase que no es un nombre. */
export function franquiciadoONulo(v: unknown): string | null {
  const t = texto(v);
  if (!/\p{L}/u.test(t)) return null;
  const n = normalizar(t);
  return NO_ES_NOMBRE.some((r) => r.test(n)) ? null : nombreOficial(t);
}

/**
 * La «TABLA DE RESULTADOS»: desde «DIMENSION AUDITADA» hasta la primera fila
 * que no tenga la forma «A) TÍTULO». El resultado global está en la columna E
 * de la primera categoría (celda combinada).
 */
function tablaDeResultados(bloque: unknown[][]): {
  dimensiones: Dimension[];
  global: number | null;
  encontrada: boolean;
} {
  const iEncabezado = bloque.findIndex((f) =>
    normalizar(texto(f?.[COL.etiqueta])).startsWith("dimension auditada"),
  );
  if (iEncabezado === -1) return { dimensiones: [], global: null, encontrada: false };

  const dimensiones: Dimension[] = [];
  for (let i = iEncabezado + 1; i < bloque.length; i++) {
    const fila = bloque[i] ?? [];
    const m = texto(fila[COL.etiqueta]).match(/^([A-Z])\)\s*(.+)$/);
    if (!m) break;
    const titulo = m[2].trim();
    const eq = CATEGORIAS[normalizar(titulo)];
    dimensiones.push({
      letra: m[1],
      codigo: eq?.codigo ?? null,
      nombre: eq?.nombre ?? titulo,
      titulo,
      peso_pct: aPorcentaje(fila[COL.peso]),
      pct: aPorcentaje(fila[COL.alcanzado]),
    });
  }
  const global = aPorcentaje(bloque[iEncabezado + 1]?.[COL.global]);
  return { dimensiones, global, encontrada: true };
}

/**
 * Respuestas fuera de opción ("SIN RESPUESTA") o vacías.
 *
 * Se recorren las filas que siguen a cada encabezado «Pregunta / Respuesta»
 * hasta la primera fila vacía, de fotos o de otra sección. No se guardan: solo
 * sirven para marcar la auditoría. Una respuesta así es un dato faltante, no
 * un "No".
 */
function respuestasFueraDeOpcion(bloque: unknown[][]): string[] {
  const fuera: string[] = [];
  let enPreguntas = false;
  for (const fila of bloque) {
    const etiqueta = normalizar(texto(fila?.[COL.etiqueta]));
    if (etiqueta === "pregunta") {
      enPreguntas = true;
      continue;
    }
    if (!enPreguntas) continue;
    if (vacia(fila) || etiqueta.startsWith("evidencia") || /^[a-z]\)/.test(etiqueta)) {
      enPreguntas = false;
      continue;
    }
    const respuesta = fila?.[COL.valor];
    if (typeof respuesta === "number") continue;
    const r = normalizar(texto(respuesta));
    if (!RESPUESTAS_VALIDAS.has(r)) {
      fuera.push(`«${texto(fila?.[COL.etiqueta]).slice(0, 60)}»: ${texto(respuesta) || "(vacía)"}`);
    }
  }
  return fuera;
}

export function parseAuditorias(
  titulos: string[],
  rangos: Record<string, unknown[][]>,
): ResultadoSync<AuditoriaCruda> {
  const filas: AuditoriaCruda[] = [];
  const descartadas: { motivo: string; detalle: string }[] = [];

  for (const titulo of titulos) {
    const partes = partesDelTitulo(titulo);
    if (!partes) continue;
    const bloque = rangos[`'${titulo}'!${RANGO}`] ?? [];

    const local = texto(campo(bloque, ETIQUETAS.local)) || partes.local;

    // La celda FECHA manda. El nombre de la pestaña es el respaldo si quedó vacía.
    const fecha = aFechaISO(campo(bloque, ETIQUETAS.fecha)) ?? partes.fecha;

    const puntaje = aPorcentaje(campo(bloque, ETIQUETAS.puntaje));
    if (puntaje === null) {
      descartadas.push({ motivo: "sin puntaje final", detalle: `${titulo} · ${local}` });
      continue;
    }

    const notas: string[] = [];
    const tabla = tablaDeResultados(bloque);
    if (!tabla.encontrada) notas.push("falta la tabla de resultados");
    else if (tabla.global === null) notas.push("la tabla de resultados no trae el resultado global");
    else if (Math.abs(tabla.global - puntaje) > TOLERANCIA_PUNTAJE) {
      notas.push(`puntaje final ${puntaje}% ≠ resultado global ${tabla.global}%`);
    }
    for (const d of tabla.dimensiones) {
      if (!d.codigo) notas.push(`categoría sin equivalencia: «${d.titulo}»`);
    }
    for (const r of respuestasFueraDeOpcion(bloque)) notas.push(`respuesta fuera de opción ${r}`);

    filas.push({
      audit_sheet_label: local,
      audit_date: fecha,
      auditor: nombreOficial(texto(campo(bloque, ETIQUETAS.auditor))) || null,
      franchisee: franquiciadoONulo(campo(bloque, ETIQUETAS.franquiciado)),
      score_pct: puntaje,
      categories: tabla.dimensiones,
      needs_review: notas.length > 0,
      review_notes: notas,
      source_sheet: titulo,
    });
  }

  return { filas, descartadas };
}
