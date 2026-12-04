-- Tres puntos de venta que las apps publican y el tablero no tenía (confirmado
-- por Daniela, 04/12/2026): las dark kitchens Burger Club y Lomos la Catedral
-- en Poeta Lugones (Rappi las nombra por la dirección, Olga Orozco 3023) y
-- Censurado · General Paz en Uber.
with nuevos(local_slug, marca_b, canal, nombre, etiqueta) as (values
  ('censurado-poeta-lugones', 'Burger Club',       'rappi', 'Burger Club · Poeta Lugones',       'Burger Club - . - Olga Orozco 3023'),
  ('censurado-poeta-lugones', 'Lomos la Catedral', 'rappi', 'Lomos la Catedral · Poeta Lugones', 'Lomos la Catedral - Olga Orozco 3023'),
  ('censurado-general-paz',   null,                'uber',  'Censurado · General Paz',           'Censurado - General Paz')
),
insertados as (
  insert into public.delivery_points (location_id, sub_brand_id, channel, formato, name)
  select l.id, sb.id, n.canal, 'normal', n.nombre
  from nuevos n
  join public.locations l on l.slug = n.local_slug
  left join public.sub_brands sb on sb.name = n.marca_b
  where not exists (
    select 1 from public.delivery_point_labels x
    where x.channel = n.canal and x.sheet_label = n.etiqueta
  )
  returning id, channel, name
)
insert into public.delivery_point_labels (delivery_point_id, channel, sheet_label)
select i.id, i.channel, n.etiqueta
from insertados i
join nuevos n on n.canal = i.channel and n.nombre = i.name;
