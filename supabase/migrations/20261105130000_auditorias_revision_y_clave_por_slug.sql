-- C18 · Auditorías con el diseño nuevo de planilla.
--
-- Se puede correr más de una vez: cada paso deja el mismo resultado.

-- 1) Marca de revisión ---------------------------------------------------
-- Una auditoría se marca cuando el puntaje de C8 no coincide con el resultado
-- global de la tabla, cuando hay respuestas fuera de opción ("SIN RESPUESTA")
-- o cuando falta la tabla de resultados. El motivo queda en review_notes.
alter table public.audits
  add column if not exists needs_review boolean not null default false,
  add column if not exists review_notes text[];

-- 2) Clave por slug del local --------------------------------------------
-- Antes: "auditoria|<texto del local>|<fecha>". Si la planilla cambiaba cómo
-- escribe el local (Recta → Recta Martinolli), la misma auditoría entraba
-- dos veces. El slug no cambia. Verificado el 05/11/2026: 120 filas, sin
-- choques con la clave nueva.
update public.audits a
set source_row_hash = 'auditoria|' || l.slug || '|' || a.audit_date::text
from public.locations l
where a.location_id = l.id
  and a.source_row_hash is distinct from 'auditoria|' || l.slug || '|' || a.audit_date::text;

-- 3) Código estable por categoría ----------------------------------------
-- Las categorías se comparan entre meses por `codigo`, no por letra ni por
-- nombre. Las seis auditorías de agosto 2026 se guardaron con el nombre
-- deducido de la letra.
--
-- En las cinco plantillas de 9 categorías la letra coincide con el código.
update public.audits a
set categories = (
  select jsonb_agg(
    c || jsonb_build_object('codigo', case c->>'letra'
      when 'A' then 'formalidades' when 'B' then 'fachada' when 'C' then 'mostrador'
      when 'D' then 'atencion' when 'E' then 'caja' when 'F' then 'cocina'
      when 'G' then 'stocks' when 'H' then 'seguridad' when 'I' then 'calificacion'
    end)
    order by c->>'letra')
  from jsonb_array_elements(a.categories) c
)
from public.locations l
where a.location_id = l.id
  and l.slug <> 'censurado-luuma'
  and a.audit_date between '2026-08-01' and '2026-08-31'
  and jsonb_typeof(a.categories) = 'array'
  and jsonb_array_length(a.categories) > 0;

-- Luuma tiene 7 categorías y en agosto ("Check Luuma") las letras eran
-- A, B, C, D, F, G, H. Con el nombre deducido de la letra quedaron corridas:
-- su D es Cocina y figuraba como "Atención al cliente". Se corrigen nombre y
-- código según el título de la pestaña vieja.
update public.audits a
set categories = (
  select jsonb_agg(
    c || case c->>'letra'
      when 'A' then '{"codigo":"formalidades","nombre":"Formalidades"}'::jsonb
      when 'B' then '{"codigo":"fachada","nombre":"Fachada y vidriera"}'::jsonb
      when 'C' then '{"codigo":"mostrador_atencion","nombre":"Mostrador y atención"}'::jsonb
      when 'D' then '{"codigo":"cocina","nombre":"Cocina"}'::jsonb
      when 'F' then '{"codigo":"stocks","nombre":"Stocks disponibles"}'::jsonb
      when 'G' then '{"codigo":"seguridad","nombre":"Elementos de seguridad"}'::jsonb
      when 'H' then '{"codigo":"calificacion","nombre":"Calif. final auditor"}'::jsonb
      else '{}'::jsonb
    end
    order by c->>'letra')
  from jsonb_array_elements(a.categories) c
)
from public.locations l
where a.location_id = l.id
  and l.slug = 'censurado-luuma'
  and a.audit_date between '2026-08-01' and '2026-08-31'
  and jsonb_typeof(a.categories) = 'array'
  and jsonb_array_length(a.categories) > 0;
