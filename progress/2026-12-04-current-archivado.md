# CURRENT.md archivado el 2026-12-04 (versión larga, antes de reducirlo a ~50 líneas)

> Esto es lo PRIMERO que se lee al retomar. Snapshot del ahora, no historia.
> Se reescribe al cerrar cada sesión. La historia comprimida va en `HISTORY.md`.
>
> **Fuente de verdad:** `features.json` (qué falta) · `specs/` (receta por feature) · este
> archivo (estado). El detalle rico de todo lo construido antes del arnés está en
> `../../memory.md` y `../HANDOFF.md`.

**Última actualización:** 2026-11-05 (parser de auditorías para el diseño nuevo: ver HISTORY)
**Feature activa:** ninguna. C17 (histórico de auditorías) cerrada el 25/09/2026: los datos ya
están en la base y el código se publicó el mismo día (commit 53409b1).
**Lo primero que conviene abrir:** los pendientes con el cliente (umbrales de delivery, Woops,
Compras/ventas) o la paleta propia (C11).
**En stand by:** C12 (plan de acción), por decisión de Daniela.
**En producción:** https://dashboard-cenfor.vercel.app

**⚠ El cron diario no está guardando (detectado el 28/09/2026).** La base tenía 29 reseñas, la última
del 01/09, mientras la planilla ya tenía 57 hasta el 28/09. Llamado a mano con el `CRON_SECRET`,
`/api/sync` en producción anda (200, 5,5 s, cero errores) y dejó la base al día. O sea, el código y
la clave están bien: lo que falla es el disparo. Sospecha principal: el límite de 2 crons del plan
Hobby es **por cuenta**, y si Papanato sumó crons el de CENFOR queda afuera. **Revisar en Vercel →
dashboard-cenfor → Settings → Cron Jobs y los logs de /api/sync.** No hay acceso a Vercel desde
Claude.

**C18 · 13 auditorías sep–oct YA EN LA BASE (05/11/2026, sync corrido desde local; total 133).
Migración 20261105130000 aplicada por Daniela. Commit cb391e1 pusheado, pero a los 10 minutos
producción seguía con el código viejo y Vercel empezó a responder "Security Checkpoint" a curl.
Si el código viejo corre, reescribe 5 auditorías de agosto con clave vieja (ya pasó una vez y se
borraron): buscar filas con `source_row_hash` que no empiece con `auditoria|censurado-` y
borrarlas.** Detalle original: Ver
`specs/C18-auditorias-diseno-nuevo/SPEC.md`. Ensayo en seco: 13 auditorías (7 sep, 6 oct), 13
matchean, 4 marcadas para revisión por "SIN RESPUESTA". Etiqueta de Recta → «Recta Martinolli»
(`20261105120000`, aplicada). **Orden obligatorio para publicar:** (1) Daniela corre
`20261105130000_auditorias_revision_y_clave_por_slug.sql` en el SQL Editor de Supabase (el
conector MCP no ve este proyecto y no hay contraseña de la base); (2) recién ahí push, porque el
sync escribe `needs_review` y sin la columna falla; (3) sync en producción y cruzar los 13
puntajes en el tablero.

**El snapshot de Google sigue en 01/09** aunque las reseñas llegan hasta el 28/09: la hoja
`Rating_Snapshot` no se actualizó. Es del lado de la planilla del cliente, no del sync.

---

## Dónde está todo parado

| Área | Estado |
|---|---|
| Reseñas de Google | funcionando, con datos reales |
| Mystery Shopper | funcionando · ahora también lista las visitas de delivery del formulario |
| Auditorías presenciales | funcionando (el dashboard es el archivo histórico que la planilla no tiene) · con el corte de planilla de agosto 2026 declarado (C16) |
| Delivery | **terminado**: Rappi, PedidosYa y Uber |
| Plan de acción | lugar reservado en el menú, sin definir con el cliente |

Datos cargados: 29 reseñas · 9 snapshots · 8 visitas de MS · 120 auditorías (ene 2025 – ago 2026) · 884 valores de
indicadores de delivery (julio y agosto 2026, tres canales) · 225 filas de motivos · 46 puntos
de venta sobre 10 locales.

---

## Filtro por año y la nueva jerarquía visual (28/09/2026)

**El filtro de fecha tiene botones de año.** Pedido de Daniela: la lista de ene 2025 a sep 2026 era
larga. Ahora es `[Todo] [2025] [2026]` + un desplegable con los meses de ese año. El año es un
**atajo para encontrar el mes, no un período** (decidido por Daniela): apretarlo no cambia ningún
número. Con un solo año cargado no hay botones de año. Mismo componente (`FiltroMeses`) en las
seis pantallas.

**Fondo gris, tarjetas beige, tres niveles de título con una sola regla.** Tokens nuevos en
`globals.css`: `--color-fondo` (#ebebe9), `--color-tarjeta` (#f8f3ea), `--color-tarjeta-borde`.
Los títulos son tres clases —`titulo-pagina`, `titulo-seccion`, `titulo-tarjeta`— con barra a la
izquierda que afina con el nivel. Los 11 títulos de sección que estaban copiados a mano usan la
clase. Al imprimir, fondo y tarjetas vuelven a blanco. Es una paleta provisoria: C11 sigue abierta.

**Evolución de auditorías, año contra año (28/09/2026).** Una línea por año sobre ene–dic
(`GraficoPorAnio`, en `src/components/graficos-anual.tsx`): dibuja los dos últimos años porque
hay dos colores de serie validados; un tercer año pide validar un tercer color. MS y Auditorías ya
no muestra evaluador ni auditor (decisión de Daniela).

**Gráficos en verde y mostaza, más chicos (28/09/2026).** Series en `--color-serie-1` (#00806f,
el verde de la fábrica de la propuesta de identidad aclarado un paso) y `--color-serie-2`
(#c28a2c, la mostaza oscurecida); par validado con el script de dataviz sobre el beige. Ventas y
Ticket lado a lado; los gráficos a todo el ancho usan `ancho={960}` para no quedar altos; barras
de 220 a 200 de alto.

---

## El histórico de auditorías está en la base (C17, 25/09/2026)

114 auditorías de ene 2025 – jul 2026, cargadas una sola vez desde la hoja `Puntaje auditorias`
del Looker con `scripts/cargar-historico-auditorias.ts` (en seco por defecto; `--escribir` para
guardar; una segunda corrida da «nuevas: 0»). No es una fuente del sync: desde agosto 2026 la
fuente sigue siendo la planilla de auditoría, que trae las dimensiones.

- **Sin desglose.** El Looker solo tiene el puntaje total: las pantallas dicen «sin desglose ·
  histórico del Looker». Se reconocen por `source_sheet` (`ORIGEN_LOOKER` en `auditorias.ts`).
- **Dos fechas corregidas**, decididas por Daniela y escritas como lista explícita en el script:
  Nueva Córdoba 26/12/2026 → 26/12/2025, y la segunda Nueva Córdoba del 28/02/2025 (94%) →
  28/03/2025, marcada «día estimado».
- **Alta Córdoba** (cerrado): 2 auditorías de ene y feb 2025, listadas con «cerrado», fuera de
  los promedios del Resumen y de la serie del gráfico.
- Números: 112 de locales activos a **89,48%** (C16 decía 110 a 89,4%, contado antes). Julio
  2026: 86,35% en 6. Con «Todo», el Resumen muestra los dos tramos: 77,0% nueva · 89,5% anterior.
- Luuma agosto 2026 da 85,46 en la base y 85,00 en el Looker. Gana la base; no se tocó.

---

## Las auditorías cambiaron de vara en agosto 2026 (C16)

En agosto de 2026 el cliente hizo más exigente la puntuación de su planilla de auditoría. El
mystery shopper no se tocó. Un puntaje de antes y uno de después no se comparan: el tramo
ene 2025 – jul 2026 promedia 89,4% en 110 visitas y agosto 2026 da 77,0% en 6.

- **La fecha del corte vive en una sola línea**, `CORTE_AUDITORIAS` en `marca.ts`. El mes de los
  cinco avisos de pantalla sale de ahí: si el corte se mueve, no hay textos que cazar.
- **La escala se deduce de la fecha**, sin columna nueva ni migración. Daniela confirmó que todas
  las auditorías de agosto usan la planilla nueva y que no hubo período de transición.
- **Un promedio no puede cruzar el corte por descuido.** `promedioAuditorias()` devuelve
  `mixto` sin ningún campo `valor` cuando el conjunto cae de los dos lados: una pantalla que
  quiera imprimir un número único ahí no compila. La regla no depende de que alguien se acuerde.
- **La planilla nueva se lee con un solo corte: 85.** Cumple o no cumple. Lo fijó Daniela como
  criterio de HOLT para el tablero, así que la pantalla lo afirma en vez de mostrarlo como
  provisorio. Las auditorías anteriores conservan los cinco cortes de su propia planilla
  (95/90/70/50). Con los 6 puntajes de agosto cumplen Carlos Paz (86,04) y Luuma (85,46).
- **El score no cambió.** La auditoría se midió y entra con su peso de 30: sacarla redistribuiría
  puntos por una razón metodológica. Lo único nuevo es que el eje dice con qué planilla se midió.
- **Hoy el corte no se puede ver funcionando en pantalla.** `audits` tiene 6 filas y todas son de
  agosto 2026, así que ningún promedio cruza nada y la serie tiene un solo mes («sin dato»). Es un
  guardarraíl para el día que entre el histórico. El caso mixto se prueba con
  `npx tsx scripts/probar-auditorias.ts`, con filas fijas.

## El Resumen administrativo está terminado (C15)

`/administracion/resumen`, área nueva «Administración» en el menú. Un mes por vez, con filtro de
local, los dos en la URL. Siete tarjetas, cuatro bloques de gráficos SVG de 13 meses y la tabla
por local. Verificado el 13/09/2026 contra la base con el build de producción.

- **Un solo período para toda la pantalla**, el mes elegido. El Looker mezcla dos —ventas y
  órdenes de 2026, los porcentajes promediados sobre veinte meses— y por eso muestra 18,5% de
  costos fijos cuando en 2026 están en 26%. La pantalla lo dice en una línea.
- **Los porcentajes se ponderan por ventas**, como el resto del tablero. Nueva Córdoba factura
  diez veces más que Poeta Lugones y pesa diez veces más.
- **Un 0 en un porcentaje es «sin dato»**, nunca 0%. Enero–mayo 2025 traen los montos vacíos.
- **Sin costos fijos o variables, la fila no aporta rentabilidad ni variación.** Poeta Lugones
  julio 2026 declara 93,57% con los variables en 0 y $1,5 M de fijos contra $7,1 M en agosto: esa
  sola fila subía julio de 3,44% a 14,19% y le ponía a agosto un ▲27,9 pts de costos fijos que no
  existió. El número real del grupo es ▲0,1 pts sobre los mismos 5 locales.
- **Cada tarjeta dice sobre cuántos locales está calculada** y la variación compara solo los que
  tienen el dato en los dos meses. En agosto faltan las órdenes de General Paz y Poeta Lugones:
  contra los seis de julio caían 31%, sobre los mismos cuatro suben 0,2%.
- **Nada de semáforos.** CENFOR no definió qué rentabilidad es buena.

Falta que el cliente explique **qué mide «Compras/ventas»** y **cómo se compone la rentabilidad**
(los costos variables ya incluyen el CMV). Y avisarle que **agosto 2026 no tiene las órdenes de
General Paz ni de Poeta Lugones**, y que **julio de Poeta Lugones tiene la carga de costos a
medias**.

## Delivery, cerrado para los tres canales

La sección Delivery muestra **lo que publican las apps**: Rappi, PedidosYa y Uber, un canal
por vez. Las visitas de delivery del mystery shopper se listan en «MS y Auditorías», junto a
las de take away y promediadas aparte: son otra fuente y otra cosa.

| Canal | Puntos de venta | Indicadores | Valores cargados |
|---|---|---|---|
| Rappi | 22 (1 cerrado) | 13 + motivos de reclamo | 517 |
| PedidosYa | 16 | 9 | 239 |
| Uber | 8 (3 sin ventas todavía) | 14 | 128 |

Julio y agosto de 2026 en los tres. Woops solo existe en PedidosYa: no vende por Rappi.

**Los indicadores son datos, no columnas.** Cada canal declara qué mide en
`delivery_metric_defs` —clave, nombre, unidad, si subir es bueno, si va en las tarjetas y el
encabezado exacto de su planilla— y los valores van a `delivery_metric_values`. De ahí salen
tres cosas: un solo parser lee las tres planillas, la pantalla dibuja los indicadores del
canal sin tener una lista en el código, y **sumar un indicador es una fila en una tabla**.

Decisiones que conviene no revertir sin motivo:

- **No hay vista de los tres canales juntos.** Solo la disponibilidad y la calificación
  existen en los tres, y ni siquiera igual: Rappi mide "Disponibilidad %", Uber "Tiempo en
  línea" y PedidosYa "Hora no disponible", que es el concepto invertido y en horas. Un
  promedio de las tres sería un número que no existe en ninguna app.
- **Cada canal declara en la pantalla cómo está hecha su cuenta.** La calificación de Rappi se
  pondera por reseñas y la de PedidosYa por evaluaciones; la de Uber va en promedio simple,
  porque Uber publica el Score pero no cuántas evaluaciones lo forman. Uber es el único que
  publica el volumen de pedidos, así que es el único cuyos porcentajes podrían ponderarse.
- **Los valores se normalizan al guardar, no al mostrar.** Un porcentaje siempre en 0–100, una
  duración siempre en minutos. La unidad la declara el catálogo, y se resolvió leyendo los
  valores FORMATEADOS de cada planilla: sin formato, `0:01:28` de Uber y `44,9%` de PedidosYa
  son la misma fracción, y las dos columnas se llaman "Tiempo de espera evitable".
- **Delivery usa el filtro de meses del tablero, pero sin «Todo».** Lo que publican las apps
  son cierres mensuales: «Todo» tendría que promediar agosto con julio, y el promedio de dos
  cierres no es un número que exista en ninguna app.
- **De cada mes se usa la carga con el cierre más reciente, nunca la suma.** Agosto de Rappi
  viene cargado dos veces —al 24 y al 31— y la segunda incluye a la primera (27 órdenes al 24,
  49 al 31). Está en `delMes()`, en `delivery.ts`.
- **Una fila sin período se saltea en silencio.** PedidosYa trae 176 filas de plantilla para
  los meses que todavía no llegaron. Contarlas como descarte llenaría de ruido el único aviso
  que importa: una tienda renombrada.
- **Ningún número está pintado de verde o rojo.** Los umbrales de mystery shopper y auditorías
  vienen de la planilla del cliente; los de delivery CENFOR no los definió. Un semáforo
  inventado se lee como criterio del cliente.
- **Alta Córdoba queda fuera de los promedios y se dice en pantalla.** Es un local cerrado con
  julio y agosto cargados: aparece con 0% de disponibilidad y hunde el número del grupo con
  una tienda que ya no existe. `getPuntosDeVenta()` los trae igual —activos e inactivos—
  porque filtrarlos en la consulta dejaba las filas de indicadores sin nombre en la pantalla.

**Verificado el 08/09/2026** con el build de producción y datos reales: los tres canales en
los dos meses; 489 filas leídas, 884 valores + 225 motivos, **cero descartadas**; dos corridas
seguidas del sync dejan los mismos conteos; `/api/sync` sin autorización sigue dando 401.

La migración de Rappi al modelo nuevo se comparó **antes** de borrar la tabla vieja: los siete
agregados de agosto —reclamos 4,8150 · cancelaciones 0,3905 · demora 32,0055 · disponibilidad
91,9240 · calificación 4,1200 · 175 reseñas · $226.330— dieron idénticos hasta el cuarto
decimal calculados con las columnas y con el catálogo.

---

## Delivery se puede mirar local por local

Además del canal y el mes, Delivery filtra por **local** (`?local=censurado-urca`). Cada app
separa en varias tiendas lo que sale de una misma cocina —Urca son cuatro puntos de venta en
Rappi: el local, su Turbo y las dark kitchens Lomos la Catedral y Burger Club—, y el filtro
las junta.

- **Recalcula la pantalla entera**, no solo la tabla: las cinco tarjetas pasan a ser el
  promedio de ese local, la variación se compara contra el mes anterior de ese mismo local y
  los motivos de reclamo se recortan. Dos números en pantalla que hablan de universos
  distintos se leen mal.
- **Identifica el local por su slug, no por su nombre.** "Nueva Córdoba" existe en las dos
  marcas. Hoy delivery es solo Censurado, pero el filtro no se confunde el día que Formaggio
  venda por app.
- **Solo se ofrecen locales con al menos un punto abierto.** Alta Córdoba ya no opera y la
  pantalla lo saca de todos los promedios: ofrecerlo en el filtro sería ofrecer un local sin
  números.
- **Los meses se recalculan sobre lo filtrado.** Si un local empezó a vender en agosto, julio
  no se ofrece en vez de abrir vacío.
- Con un local elegido **se oculta la columna Local**: repetiría el mismo valor en todas las
  filas y eso ya lo dice el filtro. El control es un `select` —hasta diez locales no entran
  como botones— y cada opción dice cuántos puntos de venta junta.

Verificado el 09/09/2026 con el build de producción y datos reales, los tres canales: Rappi 20
de 21 puntos → Urca 3 de 4 y Nueva Córdoba 5 de 5; PedidosYa Nueva Córdoba 3 de 3; Uber Urca 1
de 2; un slug inventado cae en «todos los locales».

---

## El filtro de fecha es uno solo, y es por mes

Las cinco pantallas usan el mismo control: **«Todo» y un mes calendario**. Reemplazó al de
Todo / 30 días / 90 días / Este año el 08/09/2026, a pedido de Daniela.

Por qué: «30 días» es un recorte que se mueve solo —el mismo link muestra otra cosa la semana
que viene, y una visita del 5 de agosto entra o sale según el día en que se mire—, y los datos
de delivery son cierres mensuales que no entraban en ese molde, así que esa sección tenía su
propio filtro y el tablero hablaba dos idiomas.

**Cada sección ofrece solo los meses que ella tiene cargados**, así nunca se elige un mes que
va a salir vacío: Reseñas agosto y septiembre, MS y Auditorías solo agosto, Delivery julio y
agosto. El menú arrastra el mes al cambiar de sección y, si esa sección no lo tiene, cae en
«Todo» en vez de mostrar una pantalla en blanco.

«Todo» sigue siendo el default: con 29 reseñas y 8 visitas repartidas en dos o tres meses,
abrir filtrado por uno daría una primera impresión de tablero medio vacío.

El componente es `FiltroMeses` y es un **desplegable siempre**, desde el 09/09/2026. Antes eran
botones hasta seis meses y `select` de ahí en adelante: el control cambiaba de forma solo, y en
un tablero que acumula un mes por mes esa forma dura poco. Verificado el 08/09/2026: 27 reseñas
en agosto + 2 en septiembre = las 29 de «Todo».

Los únicos filtros que siguen siendo botones son **marca** y **canal**: listas cortas y fijas
que no crecen con el tiempo.

## Los números económicos ya están en la base (C15, sin pantalla)

Séptima fuente del sync, y la primera que no habla de calidad: ventas, órdenes, ticket
promedio, CMV, rentabilidad y estructura de costos por local y por mes, desde la planilla que
alimenta el Looker «Informe franquicias Censurado». **102 filas, cero descartadas**,
enero 2025 → agosto 2026, seis locales de Censurado. Luuma no está en esa planilla y
Formaggio no tiene datos económicos.

- Tabla propia (`financials`) con columnas fijas, **no** el catálogo de delivery: aquel
  existe porque cada app publica indicadores distintos, y acá son las mismas trece columnas
  para todos los locales.
- **La rentabilidad puede ser negativa** y así se guarda: junio de 2026 cerró en −3,29%.
- **Los costos variables YA INCLUYEN el CMV.** Reconstruir el margen restando los dos da
  −37% sobre 2026. Por eso `totalizar()` no recalcula el margen: toma el de la planilla y lo
  pondera por ventas.
- «Recta Martinolli» es «Recta»: la equivalencia vive en `locations.looker_label`.

**La pantalla ya está escrita** (`/administracion/resumen`, 11/09/2026), a la espera del
revisor. Criterio decidido por Daniela: un solo mes, porcentajes de la planilla ponderados por
ventas, y una regla de «sin dato» por indicador en `tieneDato()` (`economico.ts`) que usan
tarjetas, variación, gráficos y tabla:

- **Un 0 en un porcentaje es sin dato.** Enero–mayo 2025 traen los porcentajes en 0.
- **El ticket solo toma filas con órdenes.** El `totalizar()` viejo daba $40.970 en agosto; da $27.827.
- **Sin costos fijos o variables, la rentabilidad de la fila es sin dato.** Saca el 93,57% de
  Poeta Lugones julio 2026: julio da 3,44% y 2026, 3,86%.
- **La variación compara solo locales con el dato en los dos meses.** Órdenes de agosto: ▲ 0,2%
  sobre los mismos 4 locales, no −31%.

Se prueba con `npx tsx scripts/probar-economico.ts` (filas fijas + base viva, sale con 1 si un
número no da). La pantalla aclara que no coincide con el Looker, que promedia sin ponderar y
mezcla períodos.

## El informe por local ya se descarga (C14)

`/operaciones/informe?local=<slug>&mes=YYYY-MM`, en el menú entre Delivery y Plan de acción.
Tres hojas: el score con sus ejes y el desglose de la auditoría; la visita de mystery shopper
con sus secciones y los comentarios; las métricas de cada app con su variación, las dark
kitchens del local y el lugar del plan de acción.

- **El PDF sale del diálogo de impresión del navegador**, no de un renderizador en el
  servidor: en el plan Hobby de Vercel una función con Chromium adentro no entra. Lo que se ve
  es lo que se imprime; `globals.css` oculta menú y filtros, corta las hojas y fuerza los
  colores, que el navegador descarta por defecto.
- **El informe sale del histórico de la base**, nunca de lo que la planilla muestra hoy: la de
  auditorías guarda una sola auditoría por local y la pisa.
- **Cada marca muestra su modelo.** Formaggio dice «con los dos ejes» y omite auditoría sin
  disculparse; un eje que le corresponde y falta este mes se avisa y su peso se redistribuye.
- **Los comentarios de la visita ya entran.** Estaban en la hoja de respuestas del formulario
  —«lo mejor», «qué cambiaría», observaciones— y se unen con los puntajes por marca temporal:
  5 de 5 visitas de Censurado y las 3 de Formaggio encontraron su par. Es lo único del informe
  escrito por alguien que estuvo en el local, y va textual, entre comillas.
- **Las secciones ya no se llaman «[TA] %Sec3».** El nombre lo pone el cliente en la hoja
  «Configuración de Puntaje» de su planilla y el sync lo lee de ahí.

Falta el plan de acción cargable (C12) y las recomendaciones de la auditora, que la planilla
deja en blanco: hoy los dos bloques se completan a mano sobre el PDF.

## El score de calidad ya calcula (C14, en curso)

Un número por local y por mes, con la definición del cliente (`../../TABLA_SCORE_MARCAS.md`).
Motor en `src/lib/score.ts`, pesos en `marca.ts`. **Todavía no está en ninguna pantalla**: se
verifica con `npx tsx scripts/probar-score.ts 2026-08`.

| Marca | Modelo |
|---|---|
| Censurado | Auditoría 30 · Mystery 30 · Puntuaciones 20 · Operativo 20 |
| Formaggio | Mystery 50 · Puntuaciones 50 — no se audita ni vende por apps |

- **Un eje sin dato no vale cero:** su peso se reparte entre los que sí tienen. Poeta Lugones
  no tuvo visita ni auditoría en agosto y saca 94,85 con lo que sí se midió, no un castigo.
- **Peso cero ≠ sin dato.** Formaggio no tiene auditoría porque no se audita: esa sección no
  aparece en su informe, sin aviso. Un eje que le corresponde y falta este mes sí se avisa.
- **El score es del local, sin sus dark kitchens.** Las marcas B tienen su propia sección.
- **Cada app vale una vez.** General Paz vende por Rappi con dos tiendas —la normal y la
  Turbo—: se promedian entre sí antes de entrar, o Rappi pesaría el doble que Google.
- **Puntuaciones = Google + Rappi + PedidosYa**, cada una ★/5×100. Uber queda afuera por
  definición del cliente. Los textos de las reseñas no entran en ningún cálculo.
- **Operativo = 100 − rechazados − cancelados − tiempo cerrado − reclamos**, promediando los
  canales del local. El tiempo cerrado de PedidosYa viene en minutos y se convierte sobre el
  mes calendario (24 h × días); Rappi y Uber publican disponibilidad, que es el concepto
  invertido. **Los reclamos son los que mueven este eje**: en agosto las cancelaciones dieron
  0,14% en Rappi y 0,00% en PedidosYa, contra reclamos de 3,12% y 1,69%. **«Rechazados» no
  tiene indicador**: ninguna de las tres apps lo publica —Rappi trae cancelaciones, PedidosYa
  cancelación evitable, Uber pedidos no completados—, así que hoy suma cero. El rol quedó
  declarado igual: el día que aparezca en una planilla entra marcando una fila del catálogo.
- **Qué indicador de cada app es cuál lo dice el catálogo**, en la columna `rol` (migración
  `20260909120000`): las tres apps los nombran distinto y ninguna usa la palabra
  «rechazados» de la fórmula original. Cambiar de opinión es una fila en una tabla.

**La fórmula quedó reproducida al centésimo contra el informe en papel de Carlos Paz.** Con
los reclamos adentro, el eje operativo da 84,58, que es exactamente el valor que hace cerrar
el PDF en 87,10: 0,30×85,81 + 0,30×89,47 + 0,20×88,00 + 0,20×84,58 = 87,10. Con la auditoría
de hoy (86,04, porque la planilla se pisó) da 87,17. Además, el eje Puntuaciones de Poeta
Lugones da 92,67, **idéntico** al ejemplo de la tabla del cliente. Los 10 locales calculan en
julio y agosto.

## Jerarquía visual (09/09/2026)

Cambios pedidos por Daniela, todos en `globals.css`, `ui.tsx`, `filtros.tsx` y `marca.ts`:

- **La franja del título se despega del cuerpo**: borde inferior de 2px, título en `text-2xl` y
  una barra de acento a la izquierda. Es la zona que dice dónde estás.
- **Tarjetas y tablas con borde de 2px.**
- **Dos tonos de gris nuevos.** `--color-grafito` (#55544e) para todo lo que titula algo
  —etiqueta de tarjeta, encabezado de tabla, título de sección—, que antes iba en el gris claro
  del texto secundario; `--color-nube` (#f1efeb) como fondo de la fila de encabezados, para que
  se despegue de los datos. Los títulos de sección además llevan barra de acento.
- **Los desplegables llevan su rótulo al lado: Fecha y Local.** Sin él son dos cajas iguales y
  hay que abrirlas para saber qué filtran. El `label` envuelve al `select`, así que el texto
  también es zona de clic.
- **Censurado amarillo (#eab308) y Formaggio rojo (#dc2626).** Los tonos oscuros de cada color:
  el punto se dibuja sobre blanco y un amarillo pleno no se ve. Ese color aparece solo como
  punto a la izquierda del local y en el filtro de marca — nunca como fondo con texto encima.
  Ojo al leer: el rojo de Formaggio y el rojo del semáforo («Deficiente») conviven en la misma
  tabla y no significan lo mismo.

Sigue valiendo la regla de marca blanca: la identidad vive en `marca.ts` y `globals.css`, así
que C11 —cuando llegue el material de CENFOR— es cambiar esos dos archivos.

## Dos columnas que salieron de las tablas

El 09/09/2026, a pedido de Daniela: **«Dónde perdió puntos»** de las visitas de mystery shopper
y **«Pestaña de origen»** de las auditorías. Los dos datos siguen en la base y los sigue
guardando el sync —`sections` y `source_sheet`, que es la llave con la que el dedup evita
duplicar una auditoría—: dejaron de mostrarse, no se borraron.

---

## Cómo retomar

1. `bash init.sh` → leer este archivo → `features.json`.
2. `npm run dev` levanta en **el puerto 3100** (el 3000 lo ocupa el dashboard de Papanato).

## Pendientes

**Esperando definición de Daniela / el cliente:**
- **¿Woops Nueva Córdoba operó en agosto?** En PedidosYa trae 100% de cancelación evitable con
  score «-», 0 evaluaciones y 0% de pedidos listos. Ella sola lleva el promedio de las 16
  tiendas de 0% a 6,3%. El número es el que publica la app y se muestra tal cual.
- **«Tiempo de espera evitable»: definición de Daniela (25/09/2026)** — el tiempo que se podría
  haber evitado perder mientras se preparan los pedidos. Sigue abierta la unidad: Uber lo da como
  duración y PedidosYa como porcentaje (probablemente % de pedidos con espera evitable). Se
  muestran por separado, sin compararlos.
- **Umbrales de delivery** — qué porcentaje de reclamos, cancelaciones, demora y disponibilidad
  es aceptable. Sin eso la pantalla muestra los números sin semáforo.
- placeId de Censurado Luuma.
- **Acceso de los socios (29/09/2026):** Gastón Gil (Gmail), Tomás y Benjamín Hansen (@cenforgastro.com) cargados en `emails_autorizados`. cenforgastro.com tiene el correo en Hostinger, no en Google: no pudieron entrar con ese mail y el 05/10/2026 se sumaron sus Gmail (hansenbenjamin89@ y tomashansen94@). Gastón entró el 30/09.

**Identidad visual:** CENFOR no tiene. Daniela decidió el 25/09/2026 que la paleta la definimos
nosotros más adelante (`src/lib/marca.ts`, feature C11).

**De construcción, visto por el revisor de C17 (código anterior a C17):**
- ~~`GraficoLinea` con 20 meses~~ — arreglado el 25/09/2026: rótulos de mes cada `paso` (el
  último y el elegido siempre se ven), sin el rótulo «planilla nueva» (decisión de Daniela) y la
  escala de auditorías de 55 a 100 con guías en 55/70/85.
- **Consultas que volvían vacías — resuelto el 28/09/2026.** Tres veces una pantalla se dibujó con
  una consulta vacía (0 auditorías, 0 locales) por un corte de red momentáneo contra Supabase, y
  la pantalla lo mostraba como «sin dato»: una afirmación falsa. Ahora: (1) los dos clientes de
  Supabase reintentan una vez las lecturas GET que fallan por red o 5xx
  (`src/lib/supabase/reintento.ts`; los POST no, para no duplicar escrituras del sync); (2) las
  12 consultas de las pantallas pasan por `exigir()` (`src/lib/lectura.ts`): si fallan dos veces,
  la pantalla muestra «No se pudieron leer los datos» con un botón para reintentar
  (`(panel)/error.tsx`). Una tabla que la RLS deja vacía NO es error y sigue su camino.
  **Causa encontrada (28/09):** «JWT issued at future». Con las claves nuevas de Supabase
  (`sb_secret_…`) el gateway emite un JWT por pedido; si el nodo que atiende tiene el reloj
  adelantado, la base lo rechaza con 401. Esperar no alcanza porque Node reusa la conexión y el
  reintento cae en el mismo nodo: ahora cada reintento sale por una conexión nueva (`undici`
  Agent en `reintento.ts`). Tres ciclos build + start sin fallas después del cambio; como el
  reintento no deja registro cuando rescata, eso no prueba del todo que lo esté haciendo. Si
  vuelve la pantalla de error, el log dice la tabla y el mensaje.

**Para avisar al cliente (auditorías, C17):** en la hoja `Puntaje auditorias` del Looker hay una
fecha 26/12/2026 que es 2025, y dos auditorías de Nueva Córdoba el 28/02/2025 (una es de marzo).

**Para avisar al cliente (datos económicos, C15):**
- Agosto 2026: General Paz y Poeta Lugones sin órdenes cargadas.
- Poeta Lugones julio 2026: costos variables, CMV y compras vacíos.
- Nueva Córdoba octubre y noviembre 2025: ticket promedio en 0 con las órdenes cargadas.
- Enero–mayo 2025: sin costos ni rentabilidad (salvo Carlos Paz en mayo).
- Sigue abierto con ellos qué mide Compras/ventas y cómo se compone la rentabilidad.

**Tareas manuales:**
- Avisarle al cliente que las planillas tienen las fechas con el formato roto (usan `AAAA` para
  el año). El sync lo esquiva, pero si alguien exporta o imprime, salen sin año.

**A criterio de Daniela, no son errores:**
- El Resumen no tiene todavía ninguna tarjeta de delivery. Hoy resume reseñas, mystery shopper
  y auditorías.

## Seguridad — las tres claves se rotaron el 08/09/2026

| Clave | Antes | Ahora |
|---|---|---|
| Cuenta de servicio de Google | `3c8bf146`, impresa en una conversación el 04/09 | `e9081c5f`, la vieja **borrada** en Google Cloud |
| `SUPABASE_SERVICE_ROLE_KEY` | legacy JWT (`eyJ…`) | **`sb_secret_…`**; las legacy quedaron **desactivadas** |
| `CRON_SECRET` | el original | uno nuevo de 43 caracteres |

Las tres están en `.env.local` y en Vercel (Production). **No hay ninguna copia suelta en el
disco**: `_credenciales/` quedó vacía a propósito, con una nota adentro.

La clave pública del login (`sb_publishable_XFcBwY15c…4AzLwm`) **no se tocó**: no es un secreto,
viaja al navegador de cualquiera que abra el dashboard.

> **Por qué se rotó la de Supabase y el cron:** al rotar la de Google se subió por error al repo
> un respaldo del `.env.local` (`.env.local.backup-antes-de-rotar`). El `.gitignore` cubría
> `.env*.local` y ese nombre no matcheaba. El archivo se sacó y el `.gitignore` pasa a ignorar
> `.env*` entero, pero **el commit anterior sigue en la historia de GitHub**: por eso las claves
> que estaban ahí adentro se cambiaron todas. El repo es privado.

## El cron dispara solo — verificado el 10/09/2026

Era lo único que figuraba como «sin verificar» desde que el proyecto salió a producción. Se
confirmó por la vía más directa: los cuatro commits del 09/09 se publicaron, y a la mañana
siguiente **las seis auditorías ya tenían su desglose por dimensión en la base** —9
dimensiones, 7 en Luuma— sin que nadie corriera nada a mano. El sync automático levantó el
código nuevo y guardó el dato.

**Producción responde 403 a las peticiones automatizadas, y está bien.** Es la mitigación de
sistema de Vercel: en Firewall → Overview del proyecto se ven las peticiones «Challenged»,
con Bot Protection *Inactive* y cero reglas propias. No bloquea a las personas —cualquiera
entra con su navegador— ni al cron, que sale desde adentro de Vercel. Lo que sí impide es
disparar `/api/sync` con curl desde afuera para probar: para eso está `npm run ensayo-sync`,
que corre el mismo código contra las planillas vivas sin escribir.

## El acceso del cliente, abierto (11/09/2026)

- **La app se publicó en Google.** Estaba en modo Prueba, que obliga a cargar cada correo
  también como «usuario de prueba»: dos listas para mantener en sincronía. Publicada, el
  candado queda donde tiene que estar —el trigger sobre `auth.users` y las policies de RLS,
  que preguntan las dos por `emails_autorizados`—. Publicar NO abre el tablero: solo permite
  intentar el login.
- **Para publicar hizo falta una política de privacidad.** Sin una URL válida y accesible sin
  sesión, el botón «Publicar app» queda gris. Vive en `/privacidad`, dentro del dashboard,
  fuera del guard, y se enlaza desde la pantalla de login.
- **Dar acceso a alguien = una fila en `emails_autorizados`.** No hay invitaciones ni
  contraseñas. Hoy están Daniela y `denise.lagosj@gmail.com` (CENFOR).
- **El SMTP propio no hace falta.** Estaba anotado desde la época del magic link; con login de
  Google no se envía ningún correo.

## Gotchas acumulados

- **Una columna nueva no se puede escribir enseguida: PostgREST cachea el esquema.** El sync
  corrió después de la migración de los comentarios, dijo «guardadas: 8» y dejó las tres
  columnas nuevas en null, sin un error a la vista. La corrida siguiente, un minuto después,
  las guardó bien. Después de un `alter table`, esperar y verificar el contenido, no el
  «ok» del sync.

- **`scripts/probar-score.ts` falla a veces con «defs: JWT issued at future».** Es el reloj de la
  máquina adelantado contra Supabase, no el código: la misma corrida, repetida sin tocar nada,
  pasa. Cae en una consulta cualquiera de las ocho y el script muere ahí, así que parece un error
  de datos. Si aparece, repetir antes de investigar.

- **Turbopack no anda en esta máquina; webpack sí.** `npm run dev` ya lleva `--webpack`. Si las
  pantallas dan 500 y `/api/sync` responde 200, esa es la firma: panic de Turbopack al compilar
  `globals.css` (`exit code: 0xc0000142`). Reiniciar no lo resuelve.
- **Next se planta si ya hay un dev server del proyecto corriendo**, aunque se le pase otro
  puerto («Another next dev server is already running»). Para ver una pantalla sin matar el
  server de Daniela: `npm run build` y `MODO_DEMO=1 npx next start -p 3101`.
- **Una consulta de Supabase que falla devuelve `data` en null y la pantalla se dibuja vacía sin
  decir nada.** Así apareció la primera versión de Delivery, con «21 de 0 puntos de venta» y la
  columna de nombres vacía. Las consultas nuevas loguean el `error` en el server.
- **Un secreto en un archivo que no matchea el .gitignore se sube igual.** El patrón `.env*.local` no cubría `.env.local.backup-antes-de-rotar`. Ahora se ignora `.env*` entero. Antes de un `git add -A`, mirar `git status`.
- **El conector de Google Drive de Claude solo ve los archivos que creó Daniela**, no los
  compartidos con ella. Las planillas se bajan por su URL pública de export. Para leer todas
  las pestañas hay que bajar el xlsx y abrirlo con exceljs.
- **La URL de producción es `dashboard-cenfor.vercel.app`**, no la que Vercel muestra al
  terminar el deploy: esa cambia en cada push y está detrás del SSO de Vercel.
- **El tope de 2 crons diarios de Vercel es por cuenta y se comparte con Papanato.** Por eso el
  sync es una sola ruta con las 4 fuentes adentro y no cinco crons.
- **Ningún local se identifica solo por su nombre:** "Nueva Córdoba" existe en las dos marcas.
  Y ningún punto de venta se identifica por su local: Urca tiene tres.
- Google Cloud no interviene al publicar: solo se actualizan Site URL y Redirect URLs de
  Supabase, porque el navegador va a Google con el `redirect_uri` de Supabase, no con el de
  la app.

## Verificaciones que se pueden correr

```bash
bash init.sh
npm run typecheck
npm run ensayo-sync   # corre el sync contra las planillas vivas, sin escribir en la base
```
