# 28/12/2026 — Indicadores y OKR (C19)

## Qué se publicó
Área «Indicadores»: Pulso del ciclo, Avance de OKR, Indicadores por área y Ficha. Commit `6f720f5`,
en producción. Une `CENFOR · Tablero de OKR e indicadores.html` (carpeta CENFOR) al dashboard. Ese
HTML tenía los números escritos a mano y ya no se actualiza: vale lo que dice Supabase.

## Decisiones
- Los socios ven todo: el tablero no tiene permisos por sección (Daniela, 28/12).
- Los semáforos los calcula la base. Denise corrigió ese día las referencias por media: ahora cada
  serie se compara con su propia historia. Un color que no convence se cambia en la base.
- Se muestra el último mes cerrado. El mes en curso va sin color ni variación si se compara con su media.

## Seguridad
Sin sesión no se lee ninguna de las 40 tablas y vistas (probado con la clave pública). Según el SQL
de Denise, las 13 tablas controlan `esta_autorizado()` y las vistas tienen `security_invoker`.
Sin confirmar: quién puede ejecutar las funciones `cargar_*` y las políticas de `periodo_reglas` y
`cdp_dotacion`.

## Cambios de datos en la base (con OK de Daniela)
`okr_krs`, KR 2.1: `filtro_nivel` total → marca, `filtro_marca` → formaggio, y nombre →
«Unidades vendidas de Formaggio (locales)». Si Denise recarga los KR, se pueden pisar.

## KR 2.1: el nombre y el número no coinciden
El acumulado subió 6.965 unidades en noviembre (79.195 → 86.160). Los canales de Formaggio de ese
mes suman 6.964: Franquicias 4.688, Punto Venta A 1.311, Punto Venta B 414, Rappi Market 294,
Consumidor Final 258. El KR mide TODOS los canales y dice «locales». Si son solo los propios,
cambian el cálculo y la meta anual de 103.501.

## Pedido a Denise
Archivo `41_esquema_faltante.sql` y una consulta de permisos:
- Tablas `periodo_reglas` y `cdp_dotacion`, con índices, restricciones y políticas.
- Vistas `mystery_visitas_periodo` y `mystery_por_periodo`, con `security_invoker`.
- Columna `locations.fudo_account`; identity o secuencia de `fudo_sync.id`.
- Cuerpo de `cargar_indicadores_tablero`, `cargar_indicadores_financials`,
  `cargar_indicadores_fudo`, `cargar_avance_anual` y `cargar_inversion_pauta_usd`, y los grants.
- Por cada `cargar_*`: `prosecdef` y `has_function_privilege` de anon y authenticated. Lo ideal es
  `false` en los dos. Antes de revocar, confirmar con qué rol corren las cargas.

Al recibirlo: comparar con la base y guardarlo en `supabase/referencia/`, sin correrlo.

## Pendientes viejos que se cerraron
- **C18:** el código está en producción desde este deploy y las 34 auditorías desde agosto tienen la
  clave nueva.
- **Cron:** guarda. Hay filas creadas a las 08 UTC en noviembre y diciembre; la última, el 21/12.
