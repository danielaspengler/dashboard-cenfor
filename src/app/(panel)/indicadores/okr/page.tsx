import { SEMAFORO, type NivelSemaforo } from "@/lib/marca";
import { getTablero } from "@/lib/okr";
import { Card, PageHeader, SinDato } from "@/components/ui";
import { BarraTareas, FilaKR, LeyendaTareas, Semaforo, textoAvance } from "@/components/indicadores";

export const dynamic = "force-dynamic";

const NIVELES: NivelSemaforo[] = ["verde", "ambar", "rojo", "sin"];

export default async function OkrPage() {
  const { ciclo, objetivos } = await getTablero();
  const krs = objetivos.flatMap((o) => o.krs);
  const cuantos = (n: NivelSemaforo) => krs.filter((k) => k.semaforo === n).length;

  return (
    <>
      <PageHeader titulo="Avance de OKR" bajada={ciclo?.nombre} />
      <div className="space-y-8 p-7">
        {!krs.length && <SinDato>No hay un ciclo de OKR activo.</SinDato>}
        {krs.length > 0 && (
          <Card>
            <div className="titulo-tarjeta">Estado de los {krs.length} resultados clave</div>
            <div className="mt-4 flex h-5 gap-0.5 overflow-hidden rounded-sm" aria-hidden="true">
              {NIVELES.filter(cuantos).map((n) => (
                <div key={n} style={{ flex: cuantos(n), background: SEMAFORO[n].color }} />
              ))}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {NIVELES.map((n) => (
                <div key={n}>
                  <div className="mb-1 text-2xl font-semibold tabular-nums">{cuantos(n)}</div>
                  <Semaforo nivel={n} />
                </div>
              ))}
            </div>
          </Card>
        )}
        {krs.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[var(--color-grafito)]">
            <span>Barra del objetivo: tareas</span>
            <LeyendaTareas />
            <span>Barra de cada resultado: avance sobre su meta (marca negra)</span>
          </div>
        )}
        {objetivos.map((o) => (
          <section key={o.numero}>
            <Card>
              <div className="mb-4 grid items-center gap-3 lg:grid-cols-[minmax(0,1fr)_18rem_8rem]">
                <h2 className="titulo-seccion">
                  {o.numero}. {o.nombre}
                </h2>
                <BarraTareas tareas={o.tareas} />
                <div className="text-sm tabular-nums lg:text-right">{textoAvance(o.tareas)}</div>
              </div>
              {o.krs.map((k) => (
                <FilaKR key={k.clave} kr={k} />
              ))}
            </Card>
          </section>
        ))}
      </div>
    </>
  );
}
