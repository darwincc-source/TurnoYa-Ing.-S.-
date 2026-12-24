-- =====================================================
-- TurnoYa · 02_seed_ejemplo.sql
-- Datos iniciales de servicios, barberos y turnos
-- =====================================================

PRAGMA foreign_keys = ON;

INSERT OR REPLACE INTO servicios (id, nombre, descripcion, precio, minutos_promedio, imagen, activo) VALUES
  ('corte', 'Corte clásico', 'Tijera y máquina, lavado incluido.', 15, 20, 'img/serv-corte.jpg', 1),
  ('degradado', 'Degradado', 'Fade bajo, medio o alto, con acabado a navaja.', 20, 30, 'img/serv-degradado.jpg', 1),
  ('corte-barba', 'Corte + barba', 'Corte completo y perfilado de barba con toalla caliente.', 25, 35, 'img/serv-corte-barba.jpg', 1),
  ('barba', 'Perfilado de barba', 'Contorno, rebaje y aceite para barba.', 10, 15, 'img/serv-barba.jpg', 1),
  ('nino', 'Corte niño', 'Para menores de 12 años.', 12, 20, 'img/serv-nino.jpg', 1);

INSERT OR REPLACE INTO barberos (id, nombre, especialidad, activo) VALUES
  ('juan', 'Juan', 'Cortes clásicos y barba', 1),
  ('pedro', 'Pedro', 'Fade y degradados', 1),
  ('luis', 'Luis', 'Corte + barba integral', 1);

-- Nota: en ejecución automática, src/db/seed.js genera marcas de tiempo dinámicas
-- relativas a la hora actual (Date.now()) para demostrar demoras y tiempos de espera reales.
INSERT OR IGNORE INTO turnos (numero, codigo, cliente, celular, servicio_id, barbero_id, estado, origen, hora_llegada, hora_inicio, hora_fin, pagado, metodo_pago) VALUES
  (1, 'A-01', 'Mario', '951000001', 'corte', 'juan', 'listo', 'qr', 1700000000000, 1700000300000, 1700001440000, 1, 'Yape'),
  (2, 'A-02', 'Kevin', '951000002', 'degradado', 'pedro', 'listo', 'qr', 1700000600000, 1700001080000, 1700003120000, 1, 'Efectivo'),
  (3, 'A-03', 'Andrés', '951000003', 'corte-barba', 'luis', 'listo', 'presencial', 1700001200000, 1700001800000, 1700003780000, 1, 'Plin');
