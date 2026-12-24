-- =====================================================
-- TurnoYa · Respaldo integral SQL (DDL + Datos iniciales)
-- Compatible con SQLite 3 / Node.js node:sqlite
-- =====================================================

PRAGMA foreign_keys = OFF;
BEGIN TRANSACTION;

DROP TABLE IF EXISTS llamados_personal;
DROP TABLE IF EXISTS turnos;
DROP TABLE IF EXISTS barberos;
DROP TABLE IF EXISTS servicios;

CREATE TABLE servicios (
  id TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  descripcion TEXT NOT NULL,
  precio REAL NOT NULL CHECK (precio > 0),
  minutos_promedio INTEGER NOT NULL CHECK (minutos_promedio > 0),
  imagen TEXT NOT NULL,
  activo INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0, 1))
);

CREATE TABLE barberos (
  id TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  especialidad TEXT NOT NULL DEFAULT 'General',
  activo INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0, 1))
);

CREATE TABLE turnos (
  numero INTEGER PRIMARY KEY AUTOINCREMENT,
  codigo TEXT NOT NULL UNIQUE,
  cliente TEXT NOT NULL,
  celular TEXT NOT NULL,
  servicio_id TEXT NOT NULL,
  barbero_id TEXT NOT NULL,
  estado TEXT NOT NULL CHECK (estado IN ('pendiente', 'proceso', 'listo', 'cancelado')),
  origen TEXT NOT NULL DEFAULT 'qr' CHECK (origen IN ('qr', 'presencial')),
  hora_llegada INTEGER NOT NULL,
  hora_inicio INTEGER,
  hora_fin INTEGER,
  pagado INTEGER NOT NULL DEFAULT 0 CHECK (pagado IN (0, 1)),
  metodo_pago TEXT CHECK (metodo_pago IN ('Yape', 'Plin', 'Tarjeta', 'Efectivo') OR metodo_pago IS NULL),
  motivo_cancelacion TEXT,
  FOREIGN KEY (servicio_id) REFERENCES servicios(id),
  FOREIGN KEY (barbero_id) REFERENCES barberos(id)
);

CREATE TABLE llamados_personal (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  turno_numero INTEGER NOT NULL,
  mensaje TEXT NOT NULL,
  atendido INTEGER NOT NULL DEFAULT 0 CHECK (atendido IN (0, 1)),
  creado_en INTEGER NOT NULL,
  atendido_en INTEGER,
  FOREIGN KEY (turno_numero) REFERENCES turnos(numero) ON DELETE CASCADE
);

INSERT INTO servicios (id, nombre, descripcion, precio, minutos_promedio, imagen, activo) VALUES
  ('corte', 'Corte clásico', 'Tijera y máquina, lavado incluido.', 15, 20, 'img/serv-corte.jpg', 1),
  ('degradado', 'Degradado', 'Fade bajo, medio o alto, con acabado a navaja.', 20, 30, 'img/serv-degradado.jpg', 1),
  ('corte-barba', 'Corte + barba', 'Corte completo y perfilado de barba con toalla caliente.', 25, 35, 'img/serv-corte-barba.jpg', 1),
  ('barba', 'Perfilado de barba', 'Contorno, rebaje y aceite para barba.', 10, 15, 'img/serv-barba.jpg', 1),
  ('nino', 'Corte niño', 'Para menores de 12 años.', 12, 20, 'img/serv-nino.jpg', 1);

INSERT INTO barberos (id, nombre, especialidad, activo) VALUES
  ('juan', 'Juan', 'Cortes clásicos y barba', 1),
  ('pedro', 'Pedro', 'Fade y degradados', 1),
  ('luis', 'Luis', 'Corte + barba integral', 1);

INSERT INTO turnos (numero, codigo, cliente, celular, servicio_id, barbero_id, estado, origen, hora_llegada, hora_inicio, hora_fin, pagado, metodo_pago, motivo_cancelacion) VALUES
  (1, 'A-01', 'Mario', '951000001', 'corte', 'juan', 'listo', 'qr', 1797525287560, 1797525587560, 1797526727560, 1, 'Yape', NULL),
  (2, 'A-02', 'Kevin', '951000002', 'degradado', 'pedro', 'listo', 'qr', 1797525887560, 1797526367560, 1797528407560, 1, 'Efectivo', NULL),
  (3, 'A-03', 'Andrés', '951000003', 'corte-barba', 'luis', 'listo', 'presencial', 1797526487560, 1797527087560, 1797529067560, 1, 'Plin', NULL),
  (4, 'A-04', 'Diego', '951000004', 'degradado', 'juan', 'listo', 'qr', 1797526787560, 1797527087560, 1797528827560, 1, 'Yape', NULL),
  (5, 'A-05', 'Joel', '951000005', 'barba', 'pedro', 'listo', 'qr', 1797528287560, 1797528587560, 1797529607560, 1, 'Tarjeta', NULL),
  (6, 'A-06', 'Bruno', '951000006', 'degradado', 'luis', 'listo', 'qr', 1797529187560, 1797529487560, 1797531407560, 1, 'Efectivo', NULL),
  (7, 'A-07', 'Iván', '951000007', 'corte', 'juan', 'listo', 'presencial', 1797529007560, 1797529187560, 1797530447560, 1, 'Yape', NULL),
  (8, 'A-08', 'Renzo', '951000008', 'nino', 'pedro', 'listo', 'qr', 1797530087560, 1797530687560, 1797531947560, 1, 'Efectivo', NULL),
  (9, 'A-09', 'Franco', '951000009', 'corte', 'juan', 'proceso', 'qr', 1797534887560, 1797536207560, NULL, 0, NULL, NULL),
  (10, 'A-10', 'Luciano', '951000010', 'corte', 'pedro', 'proceso', 'qr', 1797533987560, 1797534827560, NULL, 0, NULL, NULL),
  (11, 'A-11', 'Sebas', '951000011', 'degradado', 'pedro', 'pendiente', 'qr', 1797535487560, NULL, NULL, 0, NULL, NULL),
  (12, 'A-12', 'Óscar', '951000012', 'corte-barba', 'pedro', 'pendiente', 'qr', 1797535967560, NULL, NULL, 0, NULL, NULL),
  (13, 'A-13', 'Tomás', '951000013', 'barba', 'juan', 'pendiente', 'qr', 1797536327560, NULL, NULL, 0, NULL, NULL);

CREATE INDEX idx_turnos_estado ON turnos(estado);
CREATE INDEX idx_turnos_barbero_estado ON turnos(barbero_id, estado);
CREATE INDEX idx_llamados_atendido ON llamados_personal(atendido);

COMMIT;
PRAGMA foreign_keys = ON;
