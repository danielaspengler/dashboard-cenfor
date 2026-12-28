import Link from "next/link";
import {
  ULTIMO_DATO,
  criterio,
  escribir,
  getIndicadores,
  leerSerie,
  mesEnCurso,
  mesesDe,
  unidadVisible,
  type IndicadorConSeries,
} from "@/lib/indicadores";
import { etiquetaMes, type Busqueda } from "@/lib/filtros";
import { FiltroOpciones } from "@/components/filtros";
import { Card, PageHeader, SinDato } from "@/components/ui";
import { Cambio, Semaforo } from "@/components/indicadores";

export const dynamic = "force-dynamic";

const TODAS = "todas";
/** Las que entran en una tarjeta; el resto se ve en la ficha. */
const SERIES_POR_TARJETA = 6;

const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function Tarjeta({ indicador, mes, enCurso }: { indicador: IndicadorConSeries; mes: string; enCurso: string }) {
  const { def, series } = indicador;
  const leidas = series
    .map((s) => ({ nombre: s.nombre, lectura: leerSerie(s, mes, enCurso) }))
    .filter((s) => s.lectura.actual);
  const visibles = leidas.slice(0, SERIES_POR_TARJETA);
  const ficha = `/indicadores/ficha?indicador=${def.clave}${mes === ULTIMO_DATO ? "" : `&mes=${mes}`}`;
  const pie = [unidadVisible(def.unidad), criterio(def)].filter(Boolean).join(" · ");

  return (
    <Card>
      <div className="mb-3">
        <h3 className="text-sm font-semibold">
          <Link href={ficha} className="underline-offset-4 hover:underline">
            {def.nombre}
          </Link>
        </h3>
        <div className="text-xs text-[var(--color-piedra)]">{pie}</div>
      </div>
      {!leidas.length && <SinDato>{series.length ? "Sin dato en este mes" : "Sin dato cargado"}</SinDato>}
      {visibles.map(({ nombre, lectura }) => (
        <div
          key={nombre}
          className="grid grid-cols-[minmax(0,1fr)_auto_5.5rem] items-center gap-x-3 border-t border-[var(--color-borde)] py-2"
        >
          <div className="min-w-0">
            <div className="text-sm">{nombre}</div>
            <div className="text-xs text-[var(--color-piedra)]">
              {lectura.actual && etiquetaMes(lectura.actual.mes)} <Cambio lectura={lectura} def={def} />
            </div>
          </div>
          <div className="text-right text-base font-semibold tabular-nums">
            {lectura.actual && escribir(lectura.actual.valor, def.unidad)}
          </div>
          <div className="text-right">
            {lectura.actual && <Semaforo nivel={lectura.actual.semaforo} texto={lectura.actual.semaforo === "sin" ? "Sin color" : undefined} />}
          </div>
        </div>
      ))}
      {leidas.length > visibles.length && (
        <Link href={ficha} className="mt-2 inline-block text-xs underline underline-offset-4">
          Ver los {leidas.length} en la ficha
        </Link>
      )}
    </Card>
  );
}

export default async function AreasPage({ searchParams }: { searchParams: Promise<Busqueda> }) {
  const [busqueda, indicadores] = await Promise.all([searchParams, getIndicadores()]);
  const enCurso = mesEnCurso();
  const meses = mesesDe(indicadores);
  const mesPedido = uno(busqueda.mes);
  const mes = mesPedido && meses.includes(mesPedido) ? mesPedido : ULTIMO_DATO;

  const areas = [...new Map(indicadores.map(({ def }) => [def.areaSlug, def.area]))]
    .map(([slug, nombre]) => ({ slug, nombre, propios: indicadores.filter((i) => i.def.areaSlug === slug) }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  const elegida = areas.find((a) => a.slug === uno(busqueda.area))?.slug ?? TODAS;
  const conDato = indicadores.filter((i) => i.series.length).length;

  return (
    <>
      <PageHeader
        titulo="Indicadores por área"
        bajada={`${indicadores.length} indicadores · ${conDato} con dato cargado`}
        extra={
          <div className="flex flex-wrap items-center gap-3">
            <FiltroOpciones
              rotulo="Área"
              param="area"
              actual={elegida}
              porDefecto={TODAS}
              opciones={[
                { valor: TODAS, etiqueta: "Todas" },
                ...areas.map((a) => ({ valor: a.slug, etiqueta: `${a.nombre} (${a.propios.length})` })),
              ]}
            />
            <FiltroOpciones
              rotulo="Mes"
              param="mes"
              actual={mes}
              porDefecto={ULTIMO_DATO}
              opciones={[
                { valor: ULTIMO_DATO, etiqueta: "Último mes cerrado" },
                ...meses.map((m) => ({ valor: m, etiqueta: `${etiquetaMes(m)}${m === enCurso ? " (en curso)" : ""}` })),
              ]}
            />
          </div>
        }
      />
      <div className="space-y-8 p-7">
        {mes === enCurso && (
          <p className="text-sm text-[var(--color-grafito)]">
            {etiquetaMes(mes)} todavía no cerró: los indicadores que se comparan con su media van sin color ni variación.
          </p>
        )}
        {areas
          .filter((a) => elegida === TODAS || a.slug === elegida)
          .map((a) => (
            <section key={a.slug}>
              <h2 className="titulo-seccion mb-3">{a.nombre}</h2>
              <div className="grid items-start gap-4 xl:grid-cols-2">
                {a.propios.map((i) => (
                  <Tarjeta key={i.def.clave} indicador={i} mes={mes} enCurso={enCurso} />
                ))}
              </div>
            </section>
          ))}
      </div>
    </>
  );
}
