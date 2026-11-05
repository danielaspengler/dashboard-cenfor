// Relevamiento del diseño nuevo de auditorías (pestañas "Local DD-MM-AAAA").
// Solo lee. Imprime títulos y las primeras filas B:E de cada pestaña nueva.
//
//   npx tsx scripts/relevar-auditoria-nueva.ts
process.loadEnvFile(".env.local");
import { fetchSheetTitles, fetchSheetRanges } from "../src/lib/google/sheets.ts";
import { PLANILLAS } from "../src/lib/sync/fuentes.ts";

async function main() {
const titulos = await fetchSheetTitles(PLANILLAS.auditorias);
console.log("PESTAÑAS:", JSON.stringify(titulos));
const nuevas = titulos.filter((t) => /\d{1,2}-\d{1,2}-\d{4}\s*$/.test(t));
const rangos = await fetchSheetRanges(PLANILLAS.auditorias, nuevas.map((t) => `'${t}'!A1:F400`));
for (const t of nuevas) {
  const filas = rangos[`'${t}'!A1:F400`];
  console.log(`\n===== ${t} (${filas.length} filas)`);
  filas.forEach((f, i) => {
    if (f.some((c) => String(c).trim())) console.log(i + 1, JSON.stringify(f));
  });
}
}
main();
