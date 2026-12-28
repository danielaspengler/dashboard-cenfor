# Estado actual — Dashboard CENFOR

**Última actualización:** 2026-12-28
**Feature activa:** C19 — Indicadores y OKR (publicada; faltan el SQL de Denise y definir el KR 2.1)
**Próximo paso:** cuando Denise mande `41_esquema_faltante.sql` y la consulta de permisos, compararlos
con la base y guardarlos en `supabase/referencia/`.

> Producción: https://dashboard-cenfor.vercel.app · dev: `npm run dev` (puerto 3100).
> Historia hasta el 05/11/2026: `progress/2026-12-04-current-archivado.md`.

## En curso
- **C19:** detalle, decisiones y pedido a Denise en `progress/2026-12-28-indicadores-y-okr.md`.
- **Denise:** SQL faltante, permisos de `cargar_*`, tildes en nombres de objetivos y KR, y avisarle que
  el KR 2.1 ya se corrigió en la base.
- El menú fijo tapa más de la mitad de la pantalla en celular, en todo el tablero.

## Pendientes de Daniela
- **KR 2.1 dice «(locales)» pero mide todos los canales, franquicias incluidas.** ¿Se cambia el nombre
  o el cálculo? Si es el cálculo, también cambia la meta (Denise).
- placeId de Google de **Formaggio Obispo Trejo** y de **Censurado Luuma**.
- Umbrales de delivery (reclamos, cancelaciones, demora, disponibilidad).
- ¿Woops Nueva Córdoba operó en agosto? (100% cancelación evitable en PedidosYa).
- Unidad de «Tiempo de espera evitable» (duración en Uber, % en PedidosYa).
- Con el cliente: qué es Compras/ventas y cómo se compone la rentabilidad (C15).
- Paleta propia (C11) · Plan de acción (C12, stand by).
- Avisos al cliente: fechas con `AAAA` en las planillas; huecos en datos económicos (ver archivado).

## Gotchas vigentes
- `npm run ensayo-sync` usa una **maqueta** de locales: sus descartes pueden ser falsos. Para el
  veredicto real, `ejecutarSync` con el cliente de servicio.
- Si un formulario/app renombra un local, el sync descarta y avisa: se resuelve con una etiqueta
  (`ms_form_label` o `delivery_point_labels`). En MS obliga a reescribir las huellas guardadas
  (`progress/2026-12-04-formaggio-obispo-trejo.md`).
- El MCP de Supabase no ve este proyecto: el esquema se cambia en el SQL Editor; los datos, con la
  clave de servicio.
- PostgREST corta en 1.000 filas sin avisar: `indicadores` ya las pasa, se lee de a páginas.
- PostgREST cachea el esquema: tras un `alter table`, verificar el contenido, no el «ok».
- Turbopack roto en esta máquina (`--webpack` ya está en `npm run dev`).
- «JWT issued at future» en scripts: reloj adelantado; repetir antes de investigar.
- Antes de `git add -A`, mirar `git status`.
