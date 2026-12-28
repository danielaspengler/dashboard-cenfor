# Estado actual — Dashboard CENFOR

**Última actualización:** 2026-12-28
**Feature activa:** C19 — área Indicadores (publicada el 28/12/2026). C18 sigue abierta: falta confirmar producción.
**Próximo paso:** Denise corrige KR 2.1 y pasa el SQL que falta.

> El CURRENT largo (hasta 05/11/2026) quedó entero en `progress/2026-12-04-current-archivado.md`.
> Producción: https://dashboard-cenfor.vercel.app · dev: `npm run dev` (puerto 3100).

## En curso
- **C19:** publicada con OK de Daniela, que la vio con su login; los socios ven todo. El push subió
  también 7e7f937 y 4147ec2. Avisos para Denise: KR 2.1 sin valor (su filtro pide «total» y el dato está por
  marca), textos sin tildes, y falta parte de su SQL (la lista está en `supabase/README.md`).
- **C18:** el código se pusheó el 05/11 pero producción seguía con el viejo. Si el viejo corre,
  reescribe 5 auditorías de agosto con clave vieja: buscar `source_row_hash` que no empiece con
  `auditoria|censurado-` y borrarlas. Spec: `specs/C18-auditorias-diseno-nuevo/SPEC.md`.
- **Cron diario:** desde el 28/09 no guardaba solo. El sync a mano anda. Revisar Vercel →
  dashboard-cenfor → Cron Jobs (el tope de 2 crons es por cuenta, compartido con Papanato).
- **04/12:** base al día (sync completo desde local). Formaggio ahora tiene 4 locales
  (Obispo Salguero + Obispo Trejo en Nueva Córdoba) y delivery 3 puntos nuevos. Detalle en
  `progress/2026-12-04-formaggio-obispo-trejo.md`.

## Pendientes de Daniela
- placeId de Google de **Formaggio Obispo Trejo** y de **Censurado Luuma**.
- Umbrales de delivery (reclamos, cancelaciones, demora, disponibilidad).
- ¿Woops Nueva Córdoba operó en agosto? (100% cancelación evitable en PedidosYa).
- Unidad de «Tiempo de espera evitable» (duración en Uber, % en PedidosYa).
- Con el cliente: qué es Compras/ventas y cómo se compone la rentabilidad (C15).
- Paleta propia (C11) · Plan de acción (C12, stand by).
- Avisos al cliente: fechas con `AAAA` en las planillas; huecos en datos económicos (ver archivado).

## Gotchas vigentes
- `npm run ensayo-sync` usa una **maqueta** de locales, no la base: sus descartes pueden ser
  falsos. Para el veredicto real, `ejecutarSync` con el cliente de servicio.
- Cuando un formulario/app renombra un local o tienda, el sync descarta y avisa: se resuelve con
  una etiqueta (`ms_form_label` o `delivery_point_labels`). En MS la huella incluye el texto
  del local: cambiar la etiqueta obliga a reescribir las huellas guardadas.
- El MCP de Supabase no ve este proyecto: las migraciones de esquema las corre Daniela en el
  SQL Editor; los cambios de datos se pueden hacer con la clave de servicio.
- Turbopack roto en esta máquina (`--webpack` ya está en `npm run dev`).
- «JWT issued at future» en scripts: reloj adelantado; repetir antes de investigar.
- PostgREST cachea el esquema: tras un `alter table`, verificar el contenido, no el «ok».
- Antes de `git add -A`, mirar `git status` (se ignoró `.env*` entero por una fuga vieja).
