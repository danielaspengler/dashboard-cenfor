-- =============================================================================
-- CENFOR · Esquema de indicadores, OKR, Fudo y tipo de cambio
-- Proyecto Supabase "Calidad - Cenfor" (rnismttcxwrydcyxpygs) · Postgres 17.6
-- Volcado del estado real de la base al 28/12/2026.
--
-- NO es un archivo para correr de nuevo sobre la base que ya existe: es el
-- registro de lo que esta corriendo. Las migraciones individuales siguen siendo
-- la fuente de verdad del historial.
--
-- CONTROLES VERIFICADOS AL 28/12/2026
--   * Las 13 politicas de lectura de estas tablas usan (select esta_autorizado())
--     envuelto en subconsulta, que es la forma que Postgres evalua una sola vez
--     por consulta en lugar de una vez por fila.
--   * Las 9 vistas del esquema public tienen security_invoker = true, asi que
--     respetan el RLS de quien consulta y no el del dueño de la vista.
--   * RLS activo en las 31 tablas de public.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1 · La funcion de autorizacion
-- -----------------------------------------------------------------------------
-- SECURITY DEFINER a proposito: necesita leer emails_autorizados, que no tiene
-- politicas y por lo tanto esta cerrada para todos los roles normales.
CREATE OR REPLACE FUNCTION public.esta_autorizado()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (
    select 1
    from public.profiles p
    join public.emails_autorizados a on lower(a.email) = lower(p.email)
    where p.id = auth.uid()
  );
$function$;


-- -----------------------------------------------------------------------------
-- 2 · Indicadores
-- -----------------------------------------------------------------------------
create table if not exists indicator_defs (
  id uuid default gen_random_uuid() not null,
  clave text not null,
  area_id uuid not null,
  nombre text not null,
  alcance text not null,
  unidad text not null,
  mejor_si_baja boolean default false not null,
  informativo boolean default false not null,
  limite_tipo text default 'fijo'::text not null,
  limite_verde numeric,
  limite_ambar numeric,
  margen_pct numeric,
  objetivo_estructural numeric,
  fuente text not null,
  consulta text not null,
  carga text default 'valores'::text not null,
  tabla_origen text,
  nota text,
  orden integer default 0 not null,
  activo boolean default true not null,
  created_at timestamp with time zone default now() not null
);
alter table indicator_defs add constraint indicator_defs_pkey PRIMARY KEY (id);
alter table indicator_defs add constraint indicator_defs_clave_key UNIQUE (clave);
alter table indicator_defs add constraint indicator_defs_area_id_fkey FOREIGN KEY (area_id) REFERENCES areas(id);
alter table indicator_defs add constraint indicator_defs_carga_check CHECK ((carga = ANY (ARRAY['valores'::text, 'tablero'::text])));
alter table indicator_defs add constraint indicator_defs_limite_tipo_check CHECK ((limite_tipo = ANY (ARRAY['fijo'::text, 'media'::text, 'sin_definir'::text])));
alter table indicator_defs add constraint indicator_defs_limite_fijo_check CHECK (((limite_tipo <> 'fijo'::text) OR ((limite_verde IS NOT NULL) AND (limite_ambar IS NOT NULL))));
alter table indicator_defs add constraint indicator_defs_limite_media_check CHECK (((limite_tipo <> 'media'::text) OR (margen_pct IS NOT NULL)));
alter table indicator_defs add constraint indicator_defs_tabla_check CHECK (((carga <> 'tablero'::text) OR (tabla_origen IS NOT NULL)));
CREATE INDEX indicator_defs_area ON public.indicator_defs USING btree (area_id);
alter table indicator_defs enable row level security;

create table if not exists indicator_values (
  id uuid default gen_random_uuid() not null,
  def_id uuid not null,
  periodo date not null,
  location_id uuid,
  brand_id uuid,
  etiqueta text,
  valor numeric not null,
  fuente text,
  created_at timestamp with time zone default now() not null
);
alter table indicator_values add constraint indicator_values_pkey PRIMARY KEY (id);
-- NULLS NOT DISTINCT es lo que hace que un total (location y brand en null)
-- no se duplique. Es la restriccion que usan todos los cargadores en su
-- "on conflict on constraint indicator_values_unico".
alter table indicator_values add constraint indicator_values_unico UNIQUE NULLS NOT DISTINCT (def_id, periodo, location_id, brand_id, etiqueta);
alter table indicator_values add constraint indicator_values_def_id_fkey FOREIGN KEY (def_id) REFERENCES indicator_defs(id) ON DELETE CASCADE;
alter table indicator_values add constraint indicator_values_brand_id_fkey FOREIGN KEY (brand_id) REFERENCES brands(id) ON DELETE CASCADE;
alter table indicator_values add constraint indicator_values_location_id_fkey FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE CASCADE;
CREATE INDEX indicator_values_def ON public.indicator_values USING btree (def_id, periodo);
CREATE INDEX indicator_values_brand ON public.indicator_values USING btree (brand_id);
CREATE INDEX indicator_values_location ON public.indicator_values USING btree (location_id);
alter table indicator_values enable row level security;

-- Referencias congeladas. Desde el 28/12/2026 la clave incluye la SERIE
-- (location_id, brand_id, etiqueta), la misma que indicator_values_unico, para
-- que cada serie se compare contra su propia media y no contra la mezcla de
-- todas. Sin eso, un indicador abierto por marca pintaba por magnitud: por
-- ejemplo cdp-unidades-producidas daba rojo los 11 meses para Censurado (370
-- unidades) y verde los 11 para Formaggio (7.728) contra una referencia unica
-- de 4.086, que era el promedio de las dos.
create table if not exists indicator_refs (
  def_id uuid not null,
  periodo date not null,
  media numeric not null,
  meses integer not null,
  congelada_en timestamp with time zone default now() not null,
  location_id uuid,
  brand_id uuid,
  etiqueta text
);
alter table indicator_refs add constraint indicator_refs_unico UNIQUE NULLS NOT DISTINCT (def_id, periodo, location_id, brand_id, etiqueta);
alter table indicator_refs add constraint indicator_refs_def_id_fkey FOREIGN KEY (def_id) REFERENCES indicator_defs(id) ON DELETE CASCADE;
alter table indicator_refs add constraint indicator_refs_brand_id_fkey FOREIGN KEY (brand_id) REFERENCES brands(id) ON DELETE CASCADE;
alter table indicator_refs add constraint indicator_refs_location_id_fkey FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE CASCADE;
alter table indicator_refs enable row level security;


-- -----------------------------------------------------------------------------
-- 3 · Tipo de cambio
-- -----------------------------------------------------------------------------
-- OJO CON EL SENTIDO: a_usd son PESOS POR UN DOLAR (ej. 1382.17), no al reves.
-- Los cargadores dividen: valor_en_pesos / a_usd = valor en USD. Las filas con
-- moneda 'USD' llevan a_usd = 1. Fuente: API de Estadisticas Cambiarias del
-- BCRA, Com. "A" 3500 mayorista, promedio de las ruedas de cada mes.
create table if not exists tipo_cambio (
  periodo date not null,
  moneda text not null,
  a_usd numeric not null,
  fuente text not null,
  cargado_en timestamp with time zone default now() not null
);
alter table tipo_cambio add constraint tipo_cambio_pkey PRIMARY KEY (periodo, moneda);
alter table tipo_cambio add constraint tipo_cambio_a_usd_check CHECK ((a_usd > (0)::numeric));
alter table tipo_cambio enable row level security;


-- -----------------------------------------------------------------------------
-- 4 · OKR
-- -----------------------------------------------------------------------------
create table if not exists okr_ciclos (
  id uuid default gen_random_uuid() not null,
  clave text not null,
  nombre text not null,
  periodo_inicio date not null,
  periodo_fin date not null,
  activo boolean default true not null,
  created_at timestamp with time zone default now() not null
);
alter table okr_ciclos add constraint okr_ciclos_pkey PRIMARY KEY (id);
alter table okr_ciclos add constraint okr_ciclos_clave_key UNIQUE (clave);
alter table okr_ciclos add constraint okr_ciclos_periodo_check CHECK ((periodo_fin >= periodo_inicio));
alter table okr_ciclos enable row level security;

create table if not exists okr_personas (
  id uuid default gen_random_uuid() not null,
  slug text not null,
  nombre text not null,
  activo boolean default true not null,
  created_at timestamp with time zone default now() not null
);
alter table okr_personas add constraint okr_personas_pkey PRIMARY KEY (id);
alter table okr_personas add constraint okr_personas_slug_key UNIQUE (slug);
alter table okr_personas enable row level security;

-- es_okr distingue los objetivos que son OKR del año de los que son de area.
create table if not exists okr_objetivos (
  id uuid default gen_random_uuid() not null,
  ciclo_id uuid not null,
  clave text not null,
  nombre text not null,
  area_id uuid,
  es_okr boolean default true not null,
  orden integer default 0 not null,
  created_at timestamp with time zone default now() not null
);
alter table okr_objetivos add constraint okr_objetivos_pkey PRIMARY KEY (id);
alter table okr_objetivos add constraint okr_objetivos_unico UNIQUE (ciclo_id, clave);
alter table okr_objetivos add constraint okr_objetivos_ciclo_id_fkey FOREIGN KEY (ciclo_id) REFERENCES okr_ciclos(id) ON DELETE CASCADE;
alter table okr_objetivos add constraint okr_objetivos_area_id_fkey FOREIGN KEY (area_id) REFERENCES areas(id);
CREATE INDEX okr_objetivos_ciclo ON public.okr_objetivos USING btree (ciclo_id);
CREATE INDEX okr_objetivos_area ON public.okr_objetivos USING btree (area_id);
alter table okr_objetivos enable row level security;

-- Tres tipos de KR:
--   'indicador' se mide solo, leyendo def_id contra meta_valor. Exige los dos.
--   'hito' avanza por tareas completadas. No puede tener def_id ni meta_valor.
--   'conteo' queda para los que se cargan a mano en okr_kr_valores.
-- filtro_nivel y filtro_marca recortan que filas de indicator_values miran los
-- de tipo 'indicador': 'marca' toma las filas por marca sin local, 'total' las
-- que no tienen ni local ni marca, 'todo' no filtra.
create table if not exists okr_krs (
  id uuid default gen_random_uuid() not null,
  objetivo_id uuid not null,
  clave text not null,
  nombre text not null,
  tipo text default 'hito'::text not null,
  def_id uuid,
  meta_valor numeric,
  meta_unidad text,
  meta_texto text,
  acumula boolean default false not null,
  mejor_si_baja boolean default false not null,
  regla text,
  orden integer default 0 not null,
  activo boolean default true not null,
  created_at timestamp with time zone default now() not null,
  filtro_nivel text default 'todo'::text not null,
  filtro_marca text
);
alter table okr_krs add constraint okr_krs_pkey PRIMARY KEY (id);
alter table okr_krs add constraint okr_krs_unico UNIQUE (objetivo_id, clave);
alter table okr_krs add constraint okr_krs_objetivo_id_fkey FOREIGN KEY (objetivo_id) REFERENCES okr_objetivos(id) ON DELETE CASCADE;
alter table okr_krs add constraint okr_krs_def_id_fkey FOREIGN KEY (def_id) REFERENCES indicator_defs(id);
alter table okr_krs add constraint okr_krs_tipo_check CHECK ((tipo = ANY (ARRAY['indicador'::text, 'hito'::text, 'conteo'::text])));
alter table okr_krs add constraint okr_krs_indicador_check CHECK (((tipo <> 'indicador'::text) OR ((def_id IS NOT NULL) AND (meta_valor IS NOT NULL))));
alter table okr_krs add constraint okr_krs_hito_check CHECK (((tipo <> 'hito'::text) OR ((def_id IS NULL) AND (meta_valor IS NULL))));
alter table okr_krs add constraint okr_krs_acumula_check CHECK (((NOT acumula) OR (tipo = 'indicador'::text)));
alter table okr_krs add constraint okr_krs_filtro_nivel_check CHECK ((filtro_nivel = ANY (ARRAY['todo'::text, 'marca'::text, 'total'::text])));
CREATE INDEX okr_krs_objetivo ON public.okr_krs USING btree (objetivo_id);
CREATE INDEX okr_krs_def ON public.okr_krs USING btree (def_id);
alter table okr_krs enable row level security;

create table if not exists okr_kr_valores (
  id uuid default gen_random_uuid() not null,
  kr_id uuid not null,
  periodo date not null,
  valor numeric not null,
  nota text,
  created_at timestamp with time zone default now() not null
);
alter table okr_kr_valores add constraint okr_kr_valores_pkey PRIMARY KEY (id);
alter table okr_kr_valores add constraint okr_kr_valores_unico UNIQUE (kr_id, periodo);
alter table okr_kr_valores add constraint okr_kr_valores_kr_id_fkey FOREIGN KEY (kr_id) REFERENCES okr_krs(id) ON DELETE CASCADE;
CREATE INDEX okr_kr_valores_kr ON public.okr_kr_valores USING btree (kr_id, periodo);
alter table okr_kr_valores enable row level security;

-- La columna de notas es "comentarios", no "nota".
-- okr_tareas_cierre_check obliga a que toda tarea completada tenga fecha de
-- cierre, por eso 5.1-02 llevo una fecha supuesta anotada en comentarios.
create table if not exists okr_tareas (
  id uuid default gen_random_uuid() not null,
  ciclo_id uuid not null,
  kr_id uuid,
  clave text,
  nombre text not null,
  responsable_id uuid,
  semana text,
  fecha_inicio date,
  fecha_limite date,
  esfuerzo text,
  estado text not null,
  prioridad text,
  lista_trabajo text,
  donde text,
  entregable text,
  fecha_cierre date,
  comentarios text,
  source_sheet text,
  created_at timestamp with time zone default now() not null
);
alter table okr_tareas add constraint okr_tareas_pkey PRIMARY KEY (id);
alter table okr_tareas add constraint okr_tareas_ciclo_id_fkey FOREIGN KEY (ciclo_id) REFERENCES okr_ciclos(id) ON DELETE CASCADE;
alter table okr_tareas add constraint okr_tareas_kr_id_fkey FOREIGN KEY (kr_id) REFERENCES okr_krs(id) ON DELETE SET NULL;
alter table okr_tareas add constraint okr_tareas_responsable_id_fkey FOREIGN KEY (responsable_id) REFERENCES okr_personas(id);
alter table okr_tareas add constraint okr_tareas_estado_check CHECK ((estado = ANY (ARRAY['pendiente'::text, 'en_proceso'::text, 'completado'::text, 'descartada'::text])));
alter table okr_tareas add constraint okr_tareas_cierre_check CHECK (((estado <> 'completado'::text) OR (fecha_cierre IS NOT NULL)));
alter table okr_tareas add constraint okr_tareas_fechas_check CHECK (((fecha_inicio IS NULL) OR (fecha_limite IS NULL) OR (fecha_limite >= fecha_inicio)));
alter table okr_tareas add constraint okr_tareas_esfuerzo_check CHECK (((esfuerzo IS NULL) OR (esfuerzo = ANY (ARRAY['S'::text, 'M'::text, 'L'::text]))));
alter table okr_tareas add constraint okr_tareas_prioridad_check CHECK (((prioridad IS NULL) OR (prioridad = ANY (ARRAY['Normal'::text, 'Alta'::text]))));
alter table okr_tareas add constraint okr_tareas_donde_check CHECK (((donde IS NULL) OR (donde = ANY (ARRAY['Planilla'::text, 'Trello'::text]))));
CREATE INDEX okr_tareas_ciclo ON public.okr_tareas USING btree (ciclo_id);
CREATE INDEX okr_tareas_kr ON public.okr_tareas USING btree (kr_id);
CREATE INDEX okr_tareas_resp ON public.okr_tareas USING btree (responsable_id);
CREATE INDEX okr_tareas_estado_idx ON public.okr_tareas USING btree (estado);
alter table okr_tareas enable row level security;


-- -----------------------------------------------------------------------------
-- 5 · Fudo
-- -----------------------------------------------------------------------------
-- UNA FILA POR sale_type, no una por local y mes. Hay que sumar DELIVERY y
-- TAKEAWAY antes de comparar contra Agrupado Looker.
-- parcial = true marca los meses que la API trajo incompletos; las vistas los
-- excluyen (noviembre de Poeta Lugones es el caso).
create table if not exists fudo_resumen (
  location_id uuid not null,
  periodo date not null,
  sale_type text not null,
  ordenes integer not null,
  ventas numeric not null,
  canceladas integer default 0 not null,
  cargado_en timestamp with time zone default now() not null,
  parcial boolean default false not null
);
alter table fudo_resumen add constraint fudo_resumen_pkey PRIMARY KEY (location_id, periodo, sale_type);
alter table fudo_resumen add constraint fudo_resumen_location_id_fkey FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE CASCADE;
alter table fudo_resumen enable row level security;

create table if not exists fudo_sales (
  location_id uuid not null,
  sale_id text not null,
  closed_at timestamp with time zone,
  created_at_fudo timestamp with time zone,
  sale_state text not null,
  sale_type text,
  total numeric not null,
  total_neto numeric,
  unidades numeric,
  items integer,
  cargado_en timestamp with time zone default now() not null
);
alter table fudo_sales add constraint fudo_sales_pkey PRIMARY KEY (location_id, sale_id);
alter table fudo_sales add constraint fudo_sales_location_id_fkey FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE CASCADE;
CREATE INDEX fudo_sales_periodo_idx ON public.fudo_sales USING btree (location_id, closed_at);
alter table fudo_sales enable row level security;

create table if not exists fudo_sync (
  id bigint not null,
  location_id uuid,
  desde date,
  hasta date,
  ventas integer,
  total numeric,
  estado text not null,
  detalle text,
  creado_en timestamp with time zone default now() not null
);
alter table fudo_sync add constraint fudo_sync_pkey PRIMARY KEY (id);
alter table fudo_sync add constraint fudo_sync_location_id_fkey FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE SET NULL;
alter table fudo_sync enable row level security;


-- -----------------------------------------------------------------------------
-- 6 · Politicas de lectura
-- -----------------------------------------------------------------------------
-- Todas con el mismo patron: SELECT, rol authenticated, y esta_autorizado()
-- ENVUELTO EN SUBCONSULTA. El parentesis no es cosmetico: sin el, Postgres
-- evalua la funcion una vez por fila en lugar de una vez por consulta.
create policy indicator_defs_read   on public.indicator_defs   for select to authenticated using ((select esta_autorizado()));
create policy indicator_values_read on public.indicator_values for select to authenticated using ((select esta_autorizado()));
create policy indicator_refs_read   on public.indicator_refs   for select to authenticated using ((select esta_autorizado()));
create policy tipo_cambio_read      on public.tipo_cambio      for select to authenticated using ((select esta_autorizado()));
create policy okr_ciclos_read       on public.okr_ciclos       for select to authenticated using ((select esta_autorizado()));
create policy okr_objetivos_read    on public.okr_objetivos    for select to authenticated using ((select esta_autorizado()));
create policy okr_krs_read          on public.okr_krs          for select to authenticated using ((select esta_autorizado()));
create policy okr_kr_valores_read   on public.okr_kr_valores   for select to authenticated using ((select esta_autorizado()));
create policy okr_personas_read     on public.okr_personas     for select to authenticated using ((select esta_autorizado()));
create policy okr_tareas_read       on public.okr_tareas       for select to authenticated using ((select esta_autorizado()));
create policy fudo_resumen_read     on public.fudo_resumen     for select to authenticated using ((select esta_autorizado()));
create policy fudo_sales_read       on public.fudo_sales       for select to authenticated using ((select esta_autorizado()));
create policy fudo_sync_read        on public.fudo_sync        for select to authenticated using ((select esta_autorizado()));


-- =============================================================================
-- 7 · Vistas
-- =============================================================================
-- Las cuatro que consume el tablero son indicadores, okr_tablero,
-- okr_avance_tareas y okr_tareas_estado. Todas con security_invoker = true: la
-- vista se ejecuta con los permisos de quien consulta, asi que el RLS de las
-- tablas de abajo sigue valiendo. Sin eso correrian con los del dueño de la
-- vista y cualquier usuario autenticado veria todo.


-- -----------------------------------------------------------------------------
-- indicadores · la vista con el semaforo resuelto
-- -----------------------------------------------------------------------------
-- El color se calcula ACA, en la base, y no en el front. Son 20 indicadores con
-- limite por media, asi que el color depende de toda la serie y no de la fila:
-- si el front filtrara por periodo o por local, el subconjunto cambiaria la
-- media y con ella el color. El front solo traduce el texto a color y forma.
--
-- referencia      = la media congelada si existe, si no la media viva.
-- vivo            = media de TODA la serie, el respaldo para lo que no se congelo.
-- Desde el 28/12/2026 ambas se agrupan por serie (local, marca, etiqueta).
create or replace view public.indicadores as
 with vivo as (
   select def_id, location_id, brand_id, etiqueta,
          avg(valor) as media, count(*) as meses
     from indicator_values
    group by def_id, location_id, brand_id, etiqueta
 )
 select d.clave,
    a.name as area,
    d.nombre,
    d.alcance,
    d.unidad,
    l.name as local,
    b.name as marca,
    v.etiqueta,
    v.periodo,
    v.valor,
    v.fuente,
    d.objetivo_estructural,
    coalesce(rf.media, vi.media) as referencia,
    rf.media is not null as referencia_congelada,
    case
      -- Los informativos y los que no tienen limite definido no pintan.
      when d.informativo or d.limite_tipo = 'sin_definir'::text then 'sin semaforo'::text
      -- Limite fijo, mas es mejor.
      when d.limite_tipo = 'fijo'::text and not d.mejor_si_baja then
        case
          when v.valor >= d.limite_verde then 'verde'::text
          when v.valor >= d.limite_ambar then 'ambar'::text
          else 'rojo'::text
        end
      -- Limite fijo, menos es mejor.
      when d.limite_tipo = 'fijo'::text then
        case
          when v.valor <= d.limite_verde then 'verde'::text
          when v.valor <= d.limite_ambar then 'ambar'::text
          else 'rojo'::text
        end
      when coalesce(rf.media, vi.media) is null then 'sin semaforo'::text
      -- Limite por media, mas es mejor: verde si supera la media mas el margen.
      when not d.mejor_si_baja then
        case
          when v.valor >= (coalesce(rf.media, vi.media) * (1::numeric + d.margen_pct / 100::numeric)) then 'verde'::text
          when v.valor >= coalesce(rf.media, vi.media) then 'ambar'::text
          else 'rojo'::text
        end
      -- Limite por media, menos es mejor.
      else
        case
          when v.valor <= (coalesce(rf.media, vi.media) * (1::numeric - d.margen_pct / 100::numeric)) then 'verde'::text
          when v.valor <= coalesce(rf.media, vi.media) then 'ambar'::text
          else 'rojo'::text
        end
    end as semaforo
   from indicator_values v
     join indicator_defs d on d.id = v.def_id
     join areas a on a.id = d.area_id
     left join vivo vi
       on vi.def_id = v.def_id
      and vi.location_id is not distinct from v.location_id
      and vi.brand_id    is not distinct from v.brand_id
      and vi.etiqueta    is not distinct from v.etiqueta
     left join indicator_refs rf
       on rf.def_id = v.def_id
      and rf.periodo = v.periodo
      and rf.location_id is not distinct from v.location_id
      and rf.brand_id    is not distinct from v.brand_id
      and rf.etiqueta    is not distinct from v.etiqueta
     left join locations l on l.id = v.location_id
     left join brands b on b.id = v.brand_id
  where d.activo;
alter view public.indicadores set (security_invoker = true);


-- -----------------------------------------------------------------------------
-- okr_avance_tareas · avance de cada KR por tareas
-- -----------------------------------------------------------------------------
-- avance_pct = completadas / vigentes, donde vigentes excluye las descartadas.
-- vencidas cuenta las que no estan completadas ni descartadas y ya pasaron su
-- fecha limite, asi que se mueve solo con el paso del tiempo.
create or replace view public.okr_avance_tareas as
 select k.id as kr_id,
    o.clave as objetivo,
    k.clave as kr,
    k.nombre,
    k.tipo,
    o.es_okr,
    count(t.id) as tareas_totales,
    count(t.id) filter (where t.estado = 'descartada'::text) as descartadas,
    count(t.id) filter (where t.estado <> 'descartada'::text) as vigentes,
    count(t.id) filter (where t.estado = 'completado'::text) as completadas,
    count(t.id) filter (where t.estado = 'en_proceso'::text) as en_proceso,
    count(t.id) filter (where t.estado = 'pendiente'::text) as pendientes,
    count(t.id) filter (where (t.estado <> all (array['completado'::text, 'descartada'::text])) and t.fecha_limite < current_date) as vencidas,
    case
      when count(t.id) filter (where t.estado <> 'descartada'::text) = 0 then null::numeric
      else round(100.0 * count(t.id) filter (where t.estado = 'completado'::text)::numeric / count(t.id) filter (where t.estado <> 'descartada'::text)::numeric, 1)
    end as avance_pct
   from okr_krs k
     join okr_objetivos o on o.id = k.objetivo_id
     left join okr_tareas t on t.kr_id = k.id
  where k.activo
  group by k.id, o.clave, k.clave, k.nombre, k.tipo, o.es_okr;
alter view public.okr_avance_tareas set (security_invoker = true);


-- -----------------------------------------------------------------------------
-- okr_tareas_estado · una fila por tarea, con el estado derivado
-- -----------------------------------------------------------------------------
-- OJO: el join contra okr_krs es INTERNO, asi que una tarea con kr_id en null
-- desaparece de esta vista. Hoy no hay ninguna, pero si aparece una tarea sin KR
-- asignado no se va a ver en el tablero.
create or replace view public.okr_tareas_estado as
 select t.id,
    t.clave,
    t.nombre,
    o.clave as objetivo,
    k.clave as kr,
    p.nombre as responsable,
    t.estado,
    t.fecha_limite,
    t.fecha_cierre,
    t.prioridad,
    t.esfuerzo,
    t.donde,
    o.es_okr,
    case
      when t.estado = 'descartada'::text then 'descartada'::text
      when t.estado = 'completado'::text then 'completado'::text
      when t.fecha_limite is null then t.estado
      when t.fecha_limite < current_date then 'vencida'::text
      when t.fecha_limite <= (current_date + 7) then 'proxima'::text
      else t.estado
    end as vista,
    case
      when (t.estado <> all (array['completado'::text, 'descartada'::text])) and t.fecha_limite < current_date then current_date - t.fecha_limite
      else null::integer
    end as dias_vencida
   from okr_tareas t
     join okr_krs k on k.id = t.kr_id
     join okr_objetivos o on o.id = k.objetivo_id
     left join okr_personas p on p.id = t.responsable_id;
alter view public.okr_tareas_estado set (security_invoker = true);


-- -----------------------------------------------------------------------------
-- okr_tablero · el KR con su meta, su valor y su color
-- -----------------------------------------------------------------------------
-- Dos origenes de valor, en este orden:
--   calculado · los KR de tipo 'indicador' se leen solos desde indicator_values.
--               Si acumula, suma toda la serie del ciclo; si no, toma el ultimo
--               periodo con dato (el LATERAL que busca el max).
--   cargado   · el ultimo valor puesto a mano en okr_kr_valores.
-- El semaforo del OKR usa su propia escala, distinta a la de indicadores:
-- verde >= 100 %, amarillo >= 85 %, rojo por debajo, gris sin dato.
create or replace view public.okr_tablero as
 with calculado as (
   select k_1.id as kr_id,
      round(
        case
          when k_1.acumula then sum(v.valor)
          else avg(v.valor) filter (where v.periodo = mx.periodo)
        end, 2) as valor,
      mx.periodo
     from okr_krs k_1
       join okr_objetivos o_1 on o_1.id = k_1.objetivo_id
       join okr_ciclos ci_1 on ci_1.id = o_1.ciclo_id
       left join brands fm on fm.slug = k_1.filtro_marca
       join lateral ( select max(v2.periodo) as periodo
             from indicator_values v2
            where v2.def_id = k_1.def_id and v2.periodo >= ci_1.periodo_inicio and v2.periodo <= ci_1.periodo_fin
              and (k_1.filtro_nivel <> 'marca'::text or v2.location_id is null and v2.brand_id is not null)
              and (k_1.filtro_nivel <> 'total'::text or v2.location_id is null and v2.brand_id is null)
              and (k_1.filtro_marca is null or v2.brand_id = fm.id)) mx on true
       join indicator_values v on v.def_id = k_1.def_id and v.periodo >= ci_1.periodo_inicio and v.periodo <= ci_1.periodo_fin
          and (k_1.filtro_nivel <> 'marca'::text or v.location_id is null and v.brand_id is not null)
          and (k_1.filtro_nivel <> 'total'::text or v.location_id is null and v.brand_id is null)
          and (k_1.filtro_marca is null or v.brand_id = fm.id)
    where k_1.tipo = 'indicador'::text
    group by k_1.id, k_1.acumula, mx.periodo
 ), cargado as (
   select z.kr_id, z.valor, z.periodo
     from ( select kr_id, valor, periodo,
              row_number() over (partition by kr_id order by periodo desc) as rn
             from okr_kr_valores) z
    where z.rn = 1
 )
 select ci.clave as ciclo,
    o.clave as objetivo,
    o.nombre as objetivo_nombre,
    o.es_okr,
    k.clave as kr,
    k.nombre as kr_nombre,
    k.tipo,
    k.meta_valor,
    k.meta_unidad,
    k.meta_texto,
    k.acumula,
    k.regla,
    coalesce(ca.valor, cg.valor) as valor,
    coalesce(ca.periodo, cg.periodo) as periodo,
    av.completadas,
    av.vigentes,
    av.avance_pct,
    av.vencidas,
    case
      when k.tipo = 'hito'::text then av.avance_pct
      when k.meta_valor is null or k.meta_valor = 0::numeric then null::numeric
      when coalesce(ca.valor, cg.valor) is null then null::numeric
      -- Si menos es mejor, el cumplimiento se invierte: meta sobre valor.
      when k.mejor_si_baja then round(100.0 * k.meta_valor / coalesce(ca.valor, cg.valor), 1)
      else round(100.0 * coalesce(ca.valor, cg.valor) / k.meta_valor, 1)
    end as pct_meta,
    case
      when k.tipo = 'hito'::text and av.avance_pct is null then 'gris'::text
      when k.tipo = 'hito'::text and av.avance_pct >= 100::numeric then 'verde'::text
      when k.tipo = 'hito'::text and av.avance_pct >= 85::numeric then 'amarillo'::text
      when k.tipo = 'hito'::text then 'rojo'::text
      when k.meta_valor is null or k.meta_valor = 0::numeric then 'gris'::text
      when coalesce(ca.valor, cg.valor) is null then 'gris'::text
      when case when k.mejor_si_baja then 100.0 * k.meta_valor / coalesce(ca.valor, cg.valor)
                else 100.0 * coalesce(ca.valor, cg.valor) / k.meta_valor end >= 100::numeric then 'verde'::text
      when case when k.mejor_si_baja then 100.0 * k.meta_valor / coalesce(ca.valor, cg.valor)
                else 100.0 * coalesce(ca.valor, cg.valor) / k.meta_valor end >= 85::numeric then 'amarillo'::text
      else 'rojo'::text
    end as semaforo_okr,
    ar.name as area,
    k.filtro_nivel,
    k.filtro_marca
   from okr_krs k
     join okr_objetivos o on o.id = k.objetivo_id
     join okr_ciclos ci on ci.id = o.ciclo_id
     left join areas ar on ar.id = o.area_id
     left join calculado ca on ca.kr_id = k.id
     left join cargado cg on cg.kr_id = k.id
     left join okr_avance_tareas av on av.kr_id = k.id
  where k.activo;
alter view public.okr_tablero set (security_invoker = true);


-- -----------------------------------------------------------------------------
-- Vistas de Fudo
-- -----------------------------------------------------------------------------
-- fudo_mensual suma los sale_type para dar un renglon por local y mes, y excluye
-- los meses parciales. unidades va en null a proposito: la API no las trae.
create or replace view public.fudo_mensual as
 select location_id,
    periodo,
    sum(ordenes) as ordenes,
    null::numeric as unidades,
    sum(ventas) as ventas,
    sum(ventas) as ventas_con_iva,
    sum(ventas) / nullif(sum(ordenes), 0)::numeric as ticket_promedio
   from fudo_resumen
  where not parcial
  group by location_id, periodo;
alter view public.fudo_mensual set (security_invoker = true);

-- OJO con el nombre: "tipo" es DELIVERY o TAKEAWAY, que es la modalidad de
-- entrega, NO el canal. Fudo no guarda si la orden vino de Rappi, PedidosYa u
-- otra app: los endpoints sale-types, sale-channels, channels y sources dan 404.
-- La participacion de apps solo se puede sacar del panel de cada app.
create or replace view public.fudo_tipo_venta as
 select location_id,
    periodo,
    sale_type as tipo,
    ordenes::bigint as ordenes,
    ventas,
    round(100.0 * ordenes::numeric / nullif(sum(ordenes) over (partition by location_id, periodo), 0)::numeric, 2) as participacion_pct
   from fudo_resumen
  where not parcial;
alter view public.fudo_tipo_venta set (security_invoker = true);

-- Fudo manda en ventas, Agrupado Looker es el respaldo. La columna fuente dice
-- cual gano, y ventas_fudo y ventas_looker quedan al lado para conciliar.
-- El control del cierre mensual compara las dos y avisa si el desvio pasa el 5 %.
create or replace view public.ventas_mensuales as
 select coalesce(f.location_id, fin.location_id) as location_id,
    coalesce(f.periodo, fin.period_start) as periodo,
    coalesce(f.ventas, fin.ventas) as ventas,
    coalesce(f.ordenes, fin.ordenes::bigint) as ordenes,
    coalesce(f.ticket_promedio, fin.ticket_promedio) as ticket_promedio,
    case
      when f.location_id is not null then 'fudo'::text
      else 'agrupado_looker'::text
    end as fuente,
    f.ventas as ventas_fudo,
    fin.ventas as ventas_looker
   from fudo_mensual f
     full join financials fin on fin.location_id = f.location_id and fin.period_start = f.periodo;
alter view public.ventas_mensuales set (security_invoker = true);


-- =============================================================================
-- 8 · Cargadores
-- =============================================================================
-- Las cinco funciones que llenan indicator_values desde las tablas de origen.
-- Todas con "set search_path = public, pg_temp" para que no se las pueda
-- secuestrar con un esquema puesto adelante. El cuerpo completo esta en las
-- migraciones 33_carga_indicadores.sql, 34_carga_financials.sql,
-- 36_metas_y_avance_anual.sql, 37_fudo_resumen_y_carga.sql y
-- 39_tipo_cambio_e_inversion_pauta.sql.
--
--   cargar_indicadores_tablero(desde, hasta)    cal-mystery, cal-auditorias-criticas,
--                                              cal-puntaje-apps, cal-google
--   cargar_indicadores_financials(desde, hasta) ordenes, ticket, ventas y las
--                                              rentabilidades, ya con el filtro
--                                              de 25 % y sin Poeta Lugones en el
--                                              promedio de la marca
--   cargar_indicadores_fudo(desde, hasta)       com-ventas-canal y
--                                              com-takeaway-vs-delivery
--   cargar_avance_anual(anio)                   % de la meta anual de ordenes
--                                              Censurado y unidades Formaggio
--   cargar_inversion_pauta_usd(anio)            consolida la pauta a USD y avisa
--                                              que meses quedaron sin cotizacion
--                                              o sin todas las marcas


-- =============================================================================
-- 9 · Como se verifico este archivo
-- =============================================================================
-- El DDL de tablas, restricciones, indices y politicas se genero desde el
-- catalogo (pg_class, pg_constraint, pg_index, pg_policies), no a mano.
--
-- Las vistas se tomaron de pg_get_viewdef y se reformatearon para que se lean:
-- minusculas en las palabras clave y "x is not distinct from y" en lugar del
-- "not x is distinct from y" que imprime Postgres. Son equivalentes, y las dos
-- que mas se tocaron se comprobaron fila por fila contra la vista viva con:
--
--   <cuerpo reescrito> except all select * from <vista>;
--
-- indicadores y okr_tablero dieron cero filas de diferencia el 28/12/2026.
-- Las otras cinco solo cambiaron de mayusculas a minusculas.
