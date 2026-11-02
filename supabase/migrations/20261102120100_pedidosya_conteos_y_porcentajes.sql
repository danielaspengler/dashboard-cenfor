-- PedidosYa: cancelación evitable en número de pedidos, y los porcentajes
-- leídos de su columna.
--
-- La planilla publica cada indicador dos veces: "Cancelación evitable %" (la
-- tasa) y "Cancelación evitable" (cuántos pedidos). Lo mismo con "Pedidos con
-- reclamos %" y "Pedidos con reclamos". El catálogo buscaba el encabezado sin
-- "%", así que leía el NÚMERO de pedidos y lo trataba como porcentaje: un
-- pedido cancelado salía 100%, tres salían 3%. El score de calidad restaba esos
-- valores.
--
-- 1. Los dos porcentajes pasan a leer su columna con "%". Siguen alimentando
--    el score (rol cancelados y reclamos), que necesita la tasa.
-- 2. La cancelación evitable en porcentaje deja de mostrarse en las tarjetas
--    y en el informe (pedido de Daniela, 02/11/2026).
-- 3. Entra el número de cancelaciones evitables, que es lo que se muestra.

update public.delivery_metric_defs
set sheet_header = 'Cancelación evitable %', destacado = false
where channel = 'pedidos_ya' and clave = 'cancelacion_evitable_pct';

update public.delivery_metric_defs
set sheet_header = 'Pedidos con reclamos %'
where channel = 'pedidos_ya' and clave = 'pedidos_con_reclamos_pct';

insert into public.delivery_metric_defs
  (channel, clave, nombre, unidad, mejor_si_baja, destacado, orden, sheet_header, pondera_con)
values
  ('pedidos_ya', 'cancelacion_evitable', 'Cancelación evitable', 'conteo', true, true, 3, 'Cancelación evitable', null)
on conflict do nothing;

-- Los valores leídos de la columna equivocada no se borran acá: el próximo
-- sync los sobrescribe (la clave es tienda + indicador + período).
