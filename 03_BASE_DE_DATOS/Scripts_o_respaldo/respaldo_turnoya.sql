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

CREATE INDEX idx_turnos_estado ON turnos(estado);
CREATE INDEX idx_turnos_barbero_estado ON turnos(barbero_id, estado);
CREATE INDEX idx_llamados_atendido ON llamados_personal(atendido);

COMMIT;
PRAGMA foreign_keys = ON;
