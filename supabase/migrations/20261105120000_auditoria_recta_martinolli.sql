-- El diseño nuevo de la planilla de auditorías escribe "Recta Martinolli" en la
-- celda LOCAL. La pestaña vieja decía "Recta", y el sync ya no la lee
-- (decisión de Daniela, 05/11/2026).
--
-- La auditoría de agosto ya guardada no cambia: su source_row_hash
-- ("auditoria|recta|2026-08-29") queda como está.
update public.locations
set audit_sheet_label = 'Recta Martinolli'
where slug = 'censurado-recta';
