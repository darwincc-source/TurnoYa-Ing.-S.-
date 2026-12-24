const path = require("node:path");

/**
 * Configuración centralizada de la aplicación TurnoYa.
 */
module.exports = {
  PORT: Number(process.env.PORT) || 3000,
  HOST: process.env.HOST || "127.0.0.1",
  DB_PATH: process.env.TURNOYA_DB_PATH || path.join(__dirname, "..", "turnoya.db"),
  PUBLIC_DIR: path.join(__dirname, "..", "public"),
  DOMAIN_FILE: path.join(__dirname, "domain", "turnos.js"),
  LOCAL_INFO: {
    nombre: "Barbería Don Juan",
    direccion: "Jr. Lima 342, Puno",
    horario: "Lun a Sáb · 9:00 a.m. – 8:00 p.m."
  },
  PINES_DEMO: {
    barbero: process.env.PIN_BARBERO || "1234",
    dueno: process.env.PIN_DUENO || "2026"
  }
};
