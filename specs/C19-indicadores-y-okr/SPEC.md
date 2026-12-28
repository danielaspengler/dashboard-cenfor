# C19 · Indicadores y OKR

> Pedido de Daniela, 28/12/2026: sumar Indicadores al menú y unir el tablero HTML de OKR.

## Qué hace
- Área «Indicadores» con cuatro pantallas: Pulso del ciclo, Avance de OKR, Indicadores por área, Ficha.
- El contenido sale del HTML; los números, de Supabase. El HTML los tenía escritos a mano.
- Valores, metas y semáforos los resuelve la base. El código no recalcula ningún límite.

## Criterios
- CA-1 · Todas las filas de `indicadores` llegan a una serie, y ninguna serie repite un mes.
- CA-2 · Sin mes elegido se muestra el último mes cerrado de cada serie.
- CA-3 · El mes en curso va sin color ni variación en los indicadores que se comparan con su media.
- CA-4 · Un indicador sin datos dice «sin dato», nunca cero.
- CA-5 · El avance de OKR excluye los objetivos con `es_okr` en false y las tareas descartadas.

CA-1, CA-2 y CA-5 se chequean con `scripts/probar-indicadores.ts`.

## Pendiente
- KR 2.1 sin valor: su filtro pide el total y el dato está cargado por marca.
- Falta parte del SQL de Denise: la lista está en `supabase/README.md`.
