import Link from "next/link";
import {
  ULTIMO_DATO,
  criterio,
  escribir,
  getIndicadores,
  leerSerie,
  mesEnCurso,
  mesesCorridos,
  unidadVisible,
  type Definicion,
  type SerieIndicador,
} from "@/lib/indicadores";
import { etiquetaMes, type Busqueda } from "@/lib/filtros";
import { FiltroOpciones } from "@/components/filtros";
import { Card, PageHeader, SinDato, Tabla, Td, Th } from "@/components/ui";
import { GraficoLinea } from "@/components/graficos";
import { Cambio, Semaforo } from "@/components/indicadores";

export const dynamic = "force-dynamic";

const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** La escala se ajusta a los datos: con el cero adentro, un puntaje de 82 a 89 sale plano. */
function escala(serie: SerieIndicador): [number, number] {
  const valores = serie.puntos.map((p) => p.valor);
  const min = Math.min(...valores);
  const max = Math.max(...valores);
  const aire = (max - min) * 0.25 || Math.abs(max) * 0.1 || 1;
  return [min >= 0 ? Math.max(0, min - aire) : min - aire, max + aire];
}

function Serie({ serie, def, meses, mes }: { serie: SerieIndicador; def: Definicion; meses: string[]; mes: string }) {
  const lectura = leerSerie(serie, mes, mesEnCurso());
  const porMes = new Map(serie.puntos.map((p) => [p.mes, p.valor]));
  return (
    <Card>
      <h3 className="titulo-subseccion">{serie.nombre}</h3>
      {lectura.actual ? (
        <div className="mb-3 mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="text-3xl font-bold tabular-nums">{escribir(lectura.actual.valor, def.unidad)}</span>
          <Semaforo nivel={lectura.actual.semaforo} texto={lectura.actual.semaforo === "sin" ? "Sin color" : undefined} />
          <span className="text-xs text-[var(--color-piedra)]">
            {etiquetaMes(lectura.actual.mes)} <Cambio lectura={lectura} def={def} />
          </span>
        </div>
      ) : (
        <div className="my-3">
          <SinDato>Sin dato en este mes</SinDato>
        </div>
      )}
      {serie.puntos.length > 1 && (
        <GraficoLinea
          titulo={`${def.nombre}, ${serie.nombre}`}
          meses={meses}
          valores={meses.map((m) => porMes.get(m) ?? null)}
          formato={(v) => escribir(v, def.unidad, true)}
          marcado={lectura.actual?.mes ?? ""}
          dominio={escala(serie)}
        />
      )}
    </Card>
  );
}

function Numeros({ series, def, meses }: { series: SerieIndicador[]; def: Definicion; meses: string[] }) {
  return (
    <Tabla>
      <thead>
        <tr>
          <Th>Período</Th>
          {series.map((s) => (
            <Th key={s.nombre} className="text-right">
              {s.nombre}
            </Th>
          ))}
        </tr>
      </thead>
      <tbody>
        {[...meses].reverse().map((m) => (
          <tr key={m}>
            <Td className="whitespace-nowrap">
              {etiquetaMes(m)}
              {m === mesEnCurso() && " (en curso)"}
            </Td>
            {series.map((s) => {
              const punto = s.puntos.find((p) => p.mes === m);
              return (
                <Td key={s.nombre} className="whitespace-nowrap text-right tabular-nums">
                  {punto ? escribir(punto.valor, def.unidad) : <SinDato>—</SinDato>}
                </Td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </Tabla>
  );
}

export default async function FichaPage({ searchParams }: { searchParams: Promise<Busqueda> }) {
  const [busqueda, indicadores] = await Promise.all([searchParams, getIndicadores()]);
  const elegido = indicadores.find((i) => i.def.clave === uno(busqueda.indicador)) ?? indicadores[0];
  if (!elegido)
    return (
      <>
        <PageHeader titulo="Ficha de indicador" />
        <div className="p-7">
          <SinDato>No hay indicadores cargados.</SinDato>
        </div>
      </>
    );

  const { def, series } = elegido;
  const meses = mesesCorridos(series);
  const mesPedido = uno(busqueda.mes);
  const mes = mesPedido && meses.includes(mesPedido) ? mesPedido : ULTIMO_DATO;
  const detalle = [def.area, `por ${def.alcance.toLowerCase()}`, unidadVisible(def.unidad), criterio(def)];

  return (
    <>
      <PageHeader
        titulo={def.nombre}
        bajada={detalle.filter(Boolean).join(" · ")}
        extra={
          <FiltroOpciones
            rotulo="Indicador"
            param="indicador"
            actual={def.clave}
            opciones={indicadores.map((i) => ({ valor: i.def.clave, etiqueta: `${i.def.area} · ${i.def.nombre}` }))}
          />
        }
      />
      <div className="space-y-8 p-7">
        <Link href={`/indicadores/areas?area=${def.areaSlug}`} className="block w-fit text-sm underline underline-offset-4">
          Volver a {def.area}
        </Link>
        {!series.length && (
          <Card>
            <SinDato>Este indicador todavía no tiene datos cargados.</SinDato>
          </Card>
        )}
        {series.length > 0 && (
          <>
            <section>
              <h2 className="titulo-seccion mb-3">Serie mensual</h2>
              <div className={`grid items-start gap-4 ${series.length > 1 ? "xl:grid-cols-2" : "max-w-4xl"}`}>
                {series.map((s) => (
                  <Serie key={s.nombre} serie={s} def={def} meses={meses} mes={mes} />
                ))}
              </div>
            </section>
            <section>
              <h2 className="titulo-seccion mb-3">Los números</h2>
              <Numeros series={series} def={def} meses={meses} />
            </section>
          </>
        )}
      </div>
    </>
  );
}
