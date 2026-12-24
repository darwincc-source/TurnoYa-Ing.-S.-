-- =====================================================
-- TurnoYa · 03_consultas_verificacion.sql
-- Consultas SQL útiles para verificación y auditoría
-- =====================================================

-- 1. Cola activa por barbero y servicio
SELECT t.codigo, t.cliente, b.nombre AS barbero, s.nombre AS servicio, t.estado, t.origen
FROM turnos t
JOIN barberos b ON b.id = t.barbero_id
JOIN servicios s ON s.id = t.servicio_id
WHERE t.estado IN ('pendiente', 'proceso')
ORDER BY t.numero ASC;

-- 2. Ventas confirmadas del día agrupadas por método de pago
SELECT t.metodo_pago, COUNT(*) AS cantidad_pagos, SUM(s.precio) AS total_soles
FROM turnos t
JOIN servicios s ON s.id = t.servicio_id
WHERE t.pagado = 1 AND t.estado != 'cancelado'
GROUP BY t.metodo_pago
ORDER BY total_soles DESC;

-- 3. Servicios más solicitados (excluyendo cancelados)
SELECT s.nombre, COUNT(t.numero) AS solicitudes, COALESCE(SUM(CASE WHEN t.pagado = 1 THEN s.precio ELSE 0 END), 0) AS recaudado
FROM servicios s
LEFT JOIN turnos t ON t.servicio_id = s.id AND t.estado != 'cancelado'
GROUP BY s.id, s.nombre
ORDER BY solicitudes DESC;

-- 4. Solicitudes de atención al personal pendientes
SELECT l.id, t.codigo, t.cliente, l.mensaje, l.creado_en
FROM llamados_personal l
JOIN turnos t ON t.numero = l.turno_numero
WHERE l.atendido = 0
ORDER BY l.creado_en DESC;
