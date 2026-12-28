// Chequea contra la base viva (solo lectura) que las pantallas de Indicadores no
// pierdan ni pisen filas. Correr:
//   MODO_DEMO=1 npx tsx --env-file=.env.local scripts/probar-indicadores.ts
import { createAdminClient } from "../src/lib/supabase/admin";
import { getIndicadores, leerSerie, mesEnCurso, ULTIMO_DATO } from "../src/lib/indicadores";
import { getTablero } from "../src/lib/okr";

let fallas = 0;
function chequear(nombre: string, ok: boolean, detalle = "") {
  if (!ok) fallas++;
  console.log(`${ok ? "✓" : "✗"} ${nombre} ${detalle}`);
}

async function main() {
  const [indicadores, tablero, conteo, tareas] = await Promise.all([
    getIndicadores(),
    getTablero(),
    createAdminClient().from("indicadores").select("clave", { count: "exact", head: true }),
    createAdminClient().from("okr_tareas_estado").select("estado, vista").eq("es_okr", true),
  ]);
  const series = indicadores.flatMap((i) => i.series.map((s) => ({ clave: i.def.clave, ...s })));
  const puntos = series.reduce((t, s) => t + s.puntos.length, 0);
  chequear("todas las filas llegan a una serie", puntos === conteo.count, `${puntos} de ${conteo.count}`);

  const pisadas = series.filter((s) => new Set(s.puntos.map((p) => p.mes)).size !== s.puntos.length);
  chequear("ninguna serie repite un mes", !pisadas.length, pisadas.map((s) => `${s.clave}/${s.nombre}`).join(", "));
  const desordenadas = series.filter((s) => s.puntos.some((p, i) => i > 0 && p.mes < s.puntos[i - 1].mes));
  chequear("las series van en orden de mes", !desordenadas.length);

  const enCurso = mesEnCurso();
  const abiertos = series.filter((s) => (leerSerie(s, ULTIMO_DATO, enCurso).actual?.mes ?? "") >= enCurso);
  chequear("el último dato nunca es el mes en curso", !abiertos.length, enCurso);

  const filas = tareas.data ?? [];
  const con = (estado: string) => filas.filter((f) => f.estado === estado).length;
  chequear("tareas completadas", tablero.tareas.completadas === con("completado"), `${con("completado")}`);
  chequear("tareas vigentes", tablero.tareas.vigentes === filas.length - con("descartada"), `${tablero.tareas.vigentes}`);
  const vencidas = filas.filter((f) => f.vista === "vencida").length;
  chequear("tareas vencidas", tablero.tareas.vencidas === vencidas, `${vencidas}`);
  if (fallas) process.exit(1);
}

main();
