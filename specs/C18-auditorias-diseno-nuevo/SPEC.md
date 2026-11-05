# C18 · Auditorías con el diseño nuevo de planilla

> Receta aprobada por Daniela el 05/11/2026. Decisiones: clave por slug + fecha, pestañas viejas sin leer, preguntas y fotos en otra feature.

## Problema

Desde septiembre 2026 la planilla "Auditoria puntajes" tiene una pestaña por auditoría
("Urca 20-09-2026", columnas B a E). El sync leía celdas fijas del diseño anterior y
descartaba todas las pestañas nuevas. Hay 13 sin cargar: 7 de septiembre y 6 de octubre.

## Ya hecho (05/11/2026, sin publicar)

- Parser nuevo (`src/lib/parsers/auditorias.ts`): pestañas por patrón de nombre, encabezado
  por etiqueta de la columna B, tabla de resultados por texto, letra tomada del prefijo "A)".
- Ensayo en seco: 13 de 13 matchean, puntaje de C8 = suma ponderada en las 13.
- `locations.audit_sheet_label` de Recta → "Recta Martinolli" (migración
  `20261105120000`, aplicada).

## Criterios de aceptación

- CA-1 · Pestañas: se toman las que cumplen `^(.+) (\d{2}-\d{2}-\d{4})$`. "Check list"
  queda afuera por no cumplir el patrón.
- CA-2 · Local: se lee de C3; si está vacía, del nombre de la pestaña sin la fecha. Se
  compara sin mayúsculas, tildes ni espacios sobrantes. Si no hay coincidencia exacta, se
  acepta una única coincidencia por prefijo de palabra ("Recta" ↔ "Recta Martinolli"). Sin
  coincidencia, o con más de una, la auditoría no se guarda y queda un aviso en el reporte.
- CA-3 · Encabezado: LOCAL, FRANQUICIADO, AUDITOR, FECHA, HORA y PUNTAJE FINAL OBTENIDO se
  ubican por la etiqueta de la columna B y se toma el valor de la columna C.
- CA-4 · Formatos: fecha d/m/aaaa → date. Puntaje, pesos y % → escala 0 a 100 con dos
  decimales (3,16% de Luuma se conserva). La hora no se guarda.
- CA-5 · Categorías: desde "DIMENSION AUDITADA" hasta la primera fila que no empieza con
  "X)". Sin cantidad fija ni letras fijas. Cada una lleva un `codigo` estable (tabla de
  equivalencias abajo), el nombre corto y el título original.
- CA-6 · Clave: `auditoria|<slug del local>|<fecha>`. Una corrección en la planilla actualiza la
  misma fila (upsert por esa clave).
- CA-7 · `source_sheet` = nombre completo de la pestaña.
- CA-8 · Revisión: la auditoría se guarda con `needs_review = true` y el motivo en
  `review_notes` cuando:
  - C8 difiere del RESULTADO GLOBAL de la tabla en más de 0,01 puntos;
  - hay una respuesta fuera de las opciones válidas (p. ej. "SIN RESPUESTA"): se toma como
    dato faltante, nunca como "No";
  - falta la tabla de resultados.
- CA-9 · Franquiciado: null si está vacío, es ".", no tiene letras o es una frase que no es
  un nombre ("No me acuerdo :(").
- CA-9b · Nombres oficiales (confirmados por Daniela el 05/11/2026): auditor "Julieta" (también para "Juli"), franquiciado "Julián Bertona" (también sin tilde), local "General Paz". Las planillas van a tener listas desplegables; la tabla `NOMBRES_OFICIALES` del parser cubre lo ya cargado.
- CA-10 · Ventana de actualización: en cada corrida, las auditorías del mes en curso y del
  anterior se insertan o actualizan. Las más viejas se insertan solo si no existen en la
  base; si existen, no se tocan.
- CA-11 · El puntaje se lee de C8, no se recalcula (NM vale 50% y NA no cuenta: lo resuelve
  la planilla).

## Tabla de equivalencias de categorías

| Título en la planilla (normalizado) | codigo | Nombre corto |
|---|---|---|
| inicio de la auditoria - formalidades | formalidades | Formalidades |
| revision de la fachada y vidriera del local | fachada | Fachada y vidriera |
| mostrador | mostrador | Mostrador |
| atencion al cliente | atencion | Atención al cliente |
| mostrador y atencion al cliente | mostrador_atencion | Mostrador y atención (solo Luuma) |
| sector de caja | caja | Sector de caja |
| cocina | cocina | Cocina |
| revision de los productos y stocks disponibles | stocks | Stocks disponibles |
| cumplimiento de elementos de seguridad | seguridad | Elementos de seguridad |
| calificacion final del auditor | calificacion | Calif. final auditor |

Un título desconocido se guarda con `codigo` null y su texto, y marca la auditoría para
revisión. "Mostrador y atención" no se compara con Mostrador ni con Atención: se compara con
los otros meses de Luuma.

**Dato a corregir:** la auditoría de Luuma de agosto (pestaña vieja "Check Luuma") se guardó
con nombres por letra y quedaron corridos: su C es "Mostrador y atención" y figura como
"Mostrador"; su D es Cocina y figura como "Atención al cliente", y así hasta la H. Se corrige
con una migración de datos.

## Diseño

- Migración: `audits.needs_review boolean not null default false`,
  `audits.review_notes text[]`. Migración de datos: `codigo` en las 6 auditorías de agosto y
  nombres corregidos en la de Luuma.
- Validación de respuestas: se recorre la columna C de las filas "Pregunta" de cada sección.
  Válidas: Si, No, NM, NA, Excelente, Muy Bueno, Bueno, Regular, Malo y números. Las preguntas
  no se guardan en esta feature.
- Ventana: antes del upsert se leen las claves existentes de `audits`; las filas fuera de la
  ventana que ya existen se sacan del lote.
- El aviso de local sin coincidencia va al reporte del sync, como los demás descartes.

## Fuera de alcance

- Guardar preguntas, comentarios y fotos (requiere tablas nuevas y código estable por
  pregunta).
- Hora de la auditoría.
- Estado borrador / entregada.
- Mostrar `needs_review` en el tablero.

## Tareas

- [x] T1 · Migración de esquema (needs_review, review_notes) y de datos (codigo, Luuma agosto).
- [x] T2 · Parser: codigo de categoría, validación de respuestas, C8 vs resultado global,
      franquiciado, local por nombre de pestaña si C3 está vacía.
- [x] T3 · Matcheo tolerante de local en `sync/locales.ts`.
- [x] T4 · Clave estable y ventana de actualización en `sync/ejecutar.ts`.
- [x] T5 · Ensayo en seco: 13 auditorías, revisión marcada en las 4 con "SIN RESPUESTA"
      (Recta 26-09, Poeta Lugones 24-10, Recta 30-10, Luuma 30-10).
- [ ] T6 · typecheck, init.sh, build. Publicar y correr el sync en producción. Cruzar los
      13 puntajes contra la planilla en el tablero.
