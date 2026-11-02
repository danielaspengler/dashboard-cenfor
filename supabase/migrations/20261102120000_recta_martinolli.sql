-- El local se llama "Recta Martinolli" en todas las pantallas.
--
-- Hasta acá el tablero decía "Recta" y la planilla del Looker "Recta
-- Martinolli". Pedido de Daniela (02/11/2026): un solo nombre, el completo.
--
-- Solo cambia el nombre que se muestra. Las etiquetas con las que cada
-- planilla nombra al local (ms_form_label, audit_sheet_label, looker_label)
-- quedan como están: son las que el sync usa para encontrarlo.
update public.locations
set name = 'Recta Martinolli'
where slug = 'censurado-recta';

-- Las tiendas de delivery del local también: "Censurado · Recta" pasa a
-- "Censurado · Recta Martinolli". Es el nombre que se muestra; las etiquetas
-- de cada app (delivery_point_labels) no se tocan.
update public.delivery_points dp
set name = regexp_replace(dp.name, '· Recta$', '· Recta Martinolli')
from public.locations l
where dp.location_id = l.id
  and l.slug = 'censurado-recta'
  and dp.name ~ '· Recta$';
