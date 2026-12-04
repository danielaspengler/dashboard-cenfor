-- Rappi y PedidosYa renombraron las tiendas de Recta a "Recta Martinolli", y
-- Uber escribe "Lomos  La Catedral - Urca" (doble espacio, con "Lomos").
-- Desde entonces el sync descartaba esas filas. Se suman las etiquetas nuevas
-- como alias del mismo punto de venta: las viejas quedan para el histórico.
insert into public.delivery_point_labels (delivery_point_id, channel, sheet_label)
select l.delivery_point_id, l.channel, v.nueva
from (values
  ('rappi',      'Censurado - Recta',          'Censurado - Recta Martinolli'),
  ('rappi',      'Lomos la Catedral - Recta',  'Lomos la Catedral - Recta Martinolli'),
  ('rappi',      'Burger Club - Recta',        'Burger Club - Recta Martinolli'),
  ('pedidos_ya', 'Censurado - Recta',          'Censurado - Recta Martinolli'),
  ('pedidos_ya', 'Lomos La catedral Recta',    'Lomos La catedral Recta Martinolli'),
  ('uber',       'La Catedral - Urca',         'Lomos  La Catedral - Urca')
) as v(canal, vieja, nueva)
join public.delivery_point_labels l on l.channel = v.canal and l.sheet_label = v.vieja
on conflict do nothing;
