# 2026-12-04 · Formaggio Obispo Trejo y etiquetas de delivery

**Síntoma:** Daniela reportó un informe de MS de Nueva Córdoba sin vincular.

**Causa:** el formulario de MS de Formaggio reemplazó "Nueva Cordoba" por
"Nueva Cordoba - Obispo Salguero" y "Nueva Cordoba - Obispo Trejo" (también en las
respuestas viejas). Eran 4 visitas descartadas, no una.

**Decisión de Daniela:** son dos locales distintos.
- `formaggio-nueva-cordoba` (mismo id/slug/placeId) = Obispo Salguero. Nombre y
  `ms_form_label` nuevos.
- `formaggio-obispo-trejo` = local nuevo, sin placeId.
- La huella (`source_row_hash`) de MS incluye el texto del local normalizado: al cambiar la
  etiqueta hubo que reescribir la huella de las 2 visitas ya guardadas para no duplicarlas.

**Delivery, en la misma corrida:** Rappi/PedidosYa renombraron Recta → "Recta Martinolli" y
Uber escribe "Lomos  La Catedral - Urca" → alias en `delivery_point_labels`. Altas nuevas
(confirmadas): Burger Club y Lomos la Catedral · Poeta Lugones (Rappi, "Olga Orozco 3023"),
Censurado · General Paz (Uber). Resultado: 3.040 valores, 0 descartes.

**Trampa:** `npm run ensayo-sync` resuelve contra una MAQUETA de locales copiada del seed,
no contra la base. Sus descartes de delivery pueden ser falsos o verdaderos: para saberlo hay
que correr `ejecutarSync` con el cliente real (como se hizo acá).

**Cómo se aplicó:** cambios de datos con la clave de servicio (supabase-js desde un script
temporal), y las tres migraciones `20261204120000/120100/120200` como registro idempotente.
