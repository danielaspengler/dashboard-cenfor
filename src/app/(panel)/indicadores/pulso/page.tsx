import { getTablero } from "@/lib/okr";
import { Card, PageHeader, SinDato, fechaCorta } from "@/components/ui";
import { BarraTareas, FilaKR, LeyendaTareas, textoAvance } from "@/components/indicadores";

export const dynamic = "force-dynamic";

export default async function PulsoPage() {
  const { ciclo, objetivos, tareas, masVieja } = await getTablero();
  if (!ciclo)
    return (
      <>
        <PageHeader titulo="Pulso del ciclo" />
        <div className="p-7">
          <SinDato>No hay un ciclo de OKR activo.</SinDato>
        </div>
      </>
    );

  const abiertas = tareas.en_proceso + tareas.pendientes;
  const medidos = objetivos.flatMap((o) => o.krs).filter((k) => k.tipo !== "hito");
  const avance = tareas.vigentes ? (tareas.completadas / tareas.vigentes) * 100 : 0;

  return (
    <>
      <PageHeader titulo="Pulso del ciclo" bajada={`${ciclo.nombre} · cierra el ${fechaCorta(ciclo.fin)}`} />
      <div className="space-y-8 p-7">
        <div className="grid gap-4 lg:grid-cols-[7fr_5fr]">
          <Card>
            <div className="titulo-tarjeta">Avance de tareas del ciclo</div>
            <div className="mb-4 mt-3 flex items-baseline gap-3">
              <span className="text-5xl font-bold tabular-nums tracking-tight">
                {avance.toFixed(1).replace(".", ",")}%
              </span>
              <span className="text-sm text-[var(--color-grafito)]">
                {tareas.completadas} de {tareas.vigentes} tareas vigentes
              </span>
            </div>
            <BarraTareas tareas={tareas} alto={20} />
            <div className="mt-3">
              <LeyendaTareas tareas={tareas} />
            </div>
          </Card>
          <Card>
            <div className="titulo-tarjeta">Tareas vencidas</div>
            <div className="mb-4 mt-3 flex items-baseline gap-3">
              <span className="text-5xl font-bold tabular-nums tracking-tight">{tareas.vencidas}</span>
              <span className="text-sm text-[var(--color-grafito)]">de {abiertas} abiertas</span>
            </div>
            <p className="text-xs text-[var(--color-grafito)]">
              {masVieja && `Fecha límite más antigua: ${fechaCorta(masVieja)}. `}
              Las {tareas.descartadas} descartadas no entran en el cálculo.
            </p>
          </Card>
        </div>

        <section>
          <h2 className="titulo-seccion mb-3">Indicadores de los objetivos</h2>
          <Card>
            <p className="mb-3 text-xs text-[var(--color-piedra)]">Barra: valor sobre la meta. Marca negra: meta.</p>
            {medidos.map((k) => (
              <FilaKR key={k.clave} kr={k} />
            ))}
          </Card>
        </section>

        <section>
          <h2 className="titulo-seccion mb-3">Avance por objetivo</h2>
          <Card>
            <p className="mb-3 text-xs text-[var(--color-piedra)]">Tareas completadas sobre tareas vigentes.</p>
            {objetivos.map((o) => (
              <div
                key={o.numero}
                className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-2 border-t border-[var(--color-borde)] py-3 lg:grid-cols-[2.5rem_minmax(0,1fr)_18rem_8rem]"
              >
                <div className="text-lg tabular-nums text-[var(--color-piedra)]">{o.numero}</div>
                <div className="text-sm font-semibold">{o.nombre}</div>
                <div className="col-start-2 lg:col-start-auto">
                  <BarraTareas tareas={o.tareas} />
                </div>
                <div className="col-start-2 text-sm tabular-nums lg:col-start-auto lg:text-right">
                  {textoAvance(o.tareas)}
                </div>
              </div>
            ))}
          </Card>
        </section>
      </div>
    </>
  );
}
