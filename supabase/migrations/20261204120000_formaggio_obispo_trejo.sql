-- Formaggio tiene dos locales en Nueva Córdoba (confirmado por Daniela, 04/12/2026).
--
-- El formulario de Mystery Shopper de Formaggio dejó de decir "Nueva Cordoba"
-- y separa "Nueva Cordoba - Obispo Salguero" y "Nueva Cordoba - Obispo Trejo".
-- Desde el 30/10/2026 el sync descartaba esas visitas por no encontrar el local.
--
-- 1. El local de siempre es Obispo Salguero: conserva su id, slug y ficha de
--    Google; cambia la etiqueta del formulario y el nombre que se muestra.
-- 2. Obispo Trejo es un local nuevo. Sin ficha de Google todavía.
-- 3. Las dos visitas ya guardadas (ago y sep) tienen una huella armada con el
--    texto viejo del formulario. Se reescribe al texto nuevo para que el
--    próximo sync las reconozca y no las duplique.

update public.locations
set ms_form_label = 'Nueva Cordoba - Obispo Salguero',
    name = 'Nueva Córdoba - Obispo Salguero'
where slug = 'formaggio-nueva-cordoba';

insert into public.locations (brand_id, slug, name, city, ms_form_label, activo)
select b.id, 'formaggio-obispo-trejo', 'Nueva Córdoba - Obispo Trejo', 'Córdoba',
       'Nueva Cordoba - Obispo Trejo', true
from public.brands b
where b.slug = 'formaggio'
on conflict (slug) do nothing;

update public.mystery_shopper_visits
set source_row_hash = replace(source_row_hash,
                              'formaggio|nueva cordoba|',
                              'formaggio|nueva cordoba - obispo salguero|')
where source_row_hash like 'formaggio|nueva cordoba|%';
