-- =====================================================
-- TurnoYa · 01_schema.sql
-- Script DDL para creación de la base de datos SQLite
-- Proyecto Integrador - Ingeniería de Software (SIS307)
-- =====================================================

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS servicios (
  id TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  descripcion TEXT NOT NULL,
  precio REAL NOT NULL CHECK (precio > 0),
  minutos_promedio INTEGER NOT NULL CHECK (minutos_promedio > 0),
  imagen TEXT NOT NULL,
  activo INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0, 1))
);

CREATE TABLE IF NOT EXISTS barberos (
  id TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  especialidad TEXT NOT NULL DEFAULT 'General',
  activo INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0, 1))
);

CREATE TABLE IF NOT EXISTS turnos (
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

CREATE TABLE IF NOT EXISTS llamados_personal (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  turno_numero INTEGER NOT NULL,
  mensaje TEXT NOT NULL,
  atendido INTEGER NOT NULL DEFAULT 0 CHECK (atendido IN (0, 1)),
  creado_en INTEGER NOT NULL,
  atendido_en INTEGER,
  FOREIGN KEY (turno_numero) REFERENCES turnos(numero) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_turnos_estado ON turnos(estado);
CREATE INDEX IF NOT EXISTS idx_turnos_barbero_estado ON turnos(barbero_id, estado);
CREATE INDEX IF NOT EXISTS idx_llamados_atendido ON llamados_personal(atendido);
