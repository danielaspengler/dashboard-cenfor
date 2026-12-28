import { COLOR_TAREAS, SEMAFORO, type NivelSemaforo } from "@/lib/marca";
import type { KeyResult, Tareas } from "@/lib/okr";
import { cambio, mesEnCurso, type Definicion, type Lectura } from "@/lib/indicadores";
import { etiquetaMes } from "@/lib/filtros";

/** El semáforo con forma, color y nombre. `texto` cambia el nombre de «sin». */
export function Semaforo({ nivel, texto }: { nivel: NivelSemaforo; texto?: string }) {
  const s = SEMAFORO[nivel];
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--color-borde)] bg-white px-2 py-0.5 text-[11px] font-medium text-[var(--color-grafito)]">
      <span aria-hidden="true" style={{ color: s.color }}>
        {s.forma}
      </span>
      {texto ?? s.nombre}
    </span>
  );
}

const ESTADOS = [
  { campo: "completadas", nombre: "completadas" },
  { campo: "en_proceso", nombre: "en proceso" },
  { campo: "pendientes", nombre: "pendientes" },
] as const;

export function BarraTareas({ tareas, alto = 10 }: { tareas: Tareas; alto?: number }) {
  return (
    <div
      className="flex w-full gap-0.5 overflow-hidden rounded-sm"
      style={{ height: alto }}
      role="img"
      aria-label={ESTADOS.map((e) => `${tareas[e.campo]} ${e.nombre}`).join(", ")}
    >
      {ESTADOS.map((e) =>
        tareas[e.campo] > 0 ? (
          <div key={e.campo} style={{ flex: tareas[e.campo], background: COLOR_TAREAS[e.campo] }} />
        ) : null,
      )}
    </div>
  );
}

export function LeyendaTareas({ tareas }: { tareas?: Tareas }) {
  return (
    <div className="flex flex-wrap gap-4 text-xs text-[var(--color-grafito)]">
      {ESTADOS.map((e) => (
        <span key={e.campo} className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: COLOR_TAREAS[e.campo] }} />
          {tareas ? `${tareas[e.campo]} ` : ""}
          {e.nombre}
        </span>
      ))}
    </div>
  );
}

export const textoAvance = (t: Tareas) =>
  t.vigentes ? `${t.completadas} de ${t.vigentes} · ${Math.round((t.completadas / t.vigentes) * 100)}%` : "sin tareas";

/** El eje llega a 125% de la meta: así se ve la marca y cuánto se la pasó. */
const EJE = 125;

export function BarraMeta({ pct }: { pct: number | null }) {
  return (
    <div className="flex items-center gap-3">
      <div className="relative h-2.5 flex-1 rounded-sm" style={{ background: COLOR_TAREAS.pendientes }}>
        {pct !== null && (
          <div
            className="absolute inset-y-0 left-0 rounded-sm bg-[var(--color-serie-1)]"
            style={{ width: `${(Math.min(EJE, Math.max(0, pct)) / EJE) * 100}%` }}
          />
        )}
        <div className="absolute -inset-y-1 w-0.5 bg-[var(--color-tinta)]" style={{ left: `${(100 / EJE) * 100}%` }} />
      </div>
      <span className="w-11 text-right text-xs tabular-nums text-[var(--color-grafito)]">
        {pct === null ? "—" : `${Math.round(pct)}%`}
      </span>
    </div>
  );
}

const TIPOS = { indicador: "Indicador", hito: "Hito", conteo: "Conteo" };

export function FilaKR({ kr }: { kr: KeyResult }) {
  const cuando = kr.mes ? ` · ${kr.acumula ? "acumulado a " : ""}${etiquetaMes(kr.mes).toLowerCase()}` : "";
  return (
    <div className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-2 border-t border-[var(--color-borde)] py-3 lg:grid-cols-[2.5rem_minmax(0,1fr)_13rem_14rem_6rem]">
      <div className="text-lg tabular-nums text-[var(--color-piedra)]">{kr.clave}</div>
      <div>
        <div className="text-sm font-semibold">{kr.nombre}</div>
        <div className="text-xs text-[var(--color-piedra)]">
          {TIPOS[kr.tipo]}
          {cuando}
        </div>
      </div>
      <div className="col-start-2 text-sm tabular-nums lg:col-start-auto">{kr.medicion}</div>
      <div className="col-start-2 lg:col-start-auto">
        <BarraMeta pct={kr.pct} />
      </div>
      <div className="col-start-2 lg:col-start-auto">
        <Semaforo nivel={kr.semaforo} />
      </div>
    </div>
  );
}

/** El cambio contra el dato anterior, que puede no ser el mes calendario previo. */
export function Cambio({ lectura, def }: { lectura: Lectura; def: Definicion }) {
  // Un mes a medias contra uno entero da una caída que no existe.
  if (def.limite_tipo === "media" && lectura.actual?.mes === mesEnCurso()) return null;
  const c = cambio(lectura, def.unidad);
  if (!c || !lectura.previo) return null;
  const contra = etiquetaMes(lectura.previo.mes).toLowerCase();
  // Menos de media décima se escribiría «0,0» con flecha: un movimiento que no existió.
  if (Math.abs(c.signo) < (def.unidad === "1 a 5" ? 0.005 : 0.05)) return <span className="text-[var(--color-piedra)]">sin cambios vs {contra}</span>;
  const bien = def.mejor_si_baja ? c.signo < 0 : c.signo > 0;
  const color = def.informativo ? SEMAFORO.sin.color : bien ? SEMAFORO.verde.color : SEMAFORO.rojo.color;
  return (
    <span style={{ color }}>
      {c.signo > 0 ? "▲" : "▼"} {c.texto} vs {contra}
    </span>
  );
}
