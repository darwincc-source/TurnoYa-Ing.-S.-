const { MINUTO, codigoTurno } = require("../domain/turnos");

const SERVICIOS_DEMO = [
  {
    id: "corte",
    imagen: "img/serv-corte.jpg",
    nombre: "Corte clásico",
    descripcion: "Tijera y máquina, lavado incluido.",
    precio: 15,
    minutosPromedio: 20,
    activo: 1
  },
  {
    id: "degradado",
    imagen: "img/serv-degradado.jpg",
    nombre: "Degradado",
    descripcion: "Fade bajo, medio o alto, con acabado a navaja.",
    precio: 20,
    minutosPromedio: 30,
    activo: 1
  },
  {
    id: "corte-barba",
    imagen: "img/serv-corte-barba.jpg",
    nombre: "Corte + barba",
    descripcion: "Corte completo y perfilado de barba con toalla caliente.",
    precio: 25,
    minutosPromedio: 35,
    activo: 1
  },
  {
    id: "barba",
    imagen: "img/serv-barba.jpg",
    nombre: "Perfilado de barba",
    descripcion: "Contorno, rebaje y aceite para barba.",
    precio: 10,
    minutosPromedio: 15,
    activo: 1
  },
  {
    id: "nino",
    imagen: "img/serv-nino.jpg",
    nombre: "Corte niño",
    descripcion: "Para menores de 12 años.",
    precio: 12,
    minutosPromedio: 20,
    activo: 1
  }
];

const BARBEROS_DEMO = [
  { id: "juan", nombre: "Juan", especialidad: "Cortes clásicos y barba", activo: 1 },
  { id: "pedro", nombre: "Pedro", especialidad: "Fade y degradados", activo: 1 },
  { id: "luis", nombre: "Luis", especialidad: "Corte + barba integral", activo: 1 }
];

const TURNOS_DEMO = [
  { numero: 1, cliente: "Mario", celular: "951000001", servicio: "corte", barbero: "juan", estado: "listo", origen: "qr", llegoHace: 190, inicioHace: 185, finHace: 166, pagado: 1, metodoPago: "Yape" },
  { numero: 2, cliente: "Kevin", celular: "951000002", servicio: "degradado", barbero: "pedro", estado: "listo", origen: "qr", llegoHace: 180, inicioHace: 172, finHace: 138, pagado: 1, metodoPago: "Efectivo" },
  { numero: 3, cliente: "Andrés", celular: "951000003", servicio: "corte-barba", barbero: "luis", estado: "listo", origen: "presencial", llegoHace: 170, inicioHace: 160, finHace: 127, pagado: 1, metodoPago: "Plin" },
  { numero: 4, cliente: "Diego", celular: "951000004", servicio: "degradado", barbero: "juan", estado: "listo", origen: "qr", llegoHace: 165, inicioHace: 160, finHace: 131, pagado: 1, metodoPago: "Yape" },
  { numero: 5, cliente: "Joel", celular: "951000005", servicio: "barba", barbero: "pedro", estado: "listo", origen: "qr", llegoHace: 140, inicioHace: 135, finHace: 118, pagado: 1, metodoPago: "Tarjeta" },
  { numero: 6, cliente: "Bruno", celular: "951000006", servicio: "degradado", barbero: "luis", estado: "listo", origen: "qr", llegoHace: 125, inicioHace: 120, finHace: 88, pagado: 1, metodoPago: "Efectivo" },
  { numero: 7, cliente: "Iván", celular: "951000007", servicio: "corte", barbero: "juan", estado: "listo", origen: "presencial", llegoHace: 128, inicioHace: 125, finHace: 104, pagado: 1, metodoPago: "Yape" },
  { numero: 8, cliente: "Renzo", celular: "951000008", servicio: "nino", barbero: "pedro", estado: "listo", origen: "qr", llegoHace: 110, inicioHace: 100, finHace: 79, pagado: 1, metodoPago: "Efectivo" },
  // En proceso (Luciano excedió 20 min promedio para demostrar alerta de demora)
  { numero: 9, cliente: "Franco", celular: "951000009", servicio: "corte", barbero: "juan", estado: "proceso", origen: "qr", llegoHace: 30, inicioHace: 8, pagado: 0, metodoPago: null },
  { numero: 10, cliente: "Luciano", celular: "951000010", servicio: "corte", barbero: "pedro", estado: "proceso", origen: "qr", llegoHace: 45, inicioHace: 31, pagado: 0, metodoPago: null },
  // Pendientes
  { numero: 11, cliente: "Sebas", celular: "951000011", servicio: "degradado", barbero: "pedro", estado: "pendiente", origen: "qr", llegoHace: 20, pagado: 0, metodoPago: null },
  { numero: 12, cliente: "Óscar", celular: "951000012", servicio: "corte-barba", barbero: "pedro", estado: "pendiente", origen: "qr", llegoHace: 12, pagado: 0, metodoPago: null },
  { numero: 13, cliente: "Tomás", celular: "951000013", servicio: "barba", barbero: "juan", estado: "pendiente", origen: "qr", llegoHace: 6, pagado: 0, metodoPago: null }
];

/**
 * Inserta los datos iniciales de demostración en la base de datos SQLite.
 */
function seedDatabase(db, forceReset) {
  const count = db.prepare("SELECT COUNT(*) AS total FROM servicios").get().total;
  if (count > 0 && !forceReset) {
    return false;
  }

  const ahora = Date.now();

  db.exec("BEGIN");
  try {
    db.exec("DELETE FROM llamados_personal;");
    db.exec("DELETE FROM turnos;");
    db.exec("DELETE FROM barberos;");
    db.exec("DELETE FROM servicios;");
    db.exec("DELETE FROM sqlite_sequence WHERE name IN ('turnos', 'llamados_personal');");

    const insServicio = db.prepare(
      "INSERT INTO servicios (id, nombre, descripcion, precio, minutos_promedio, imagen, activo) VALUES (?, ?, ?, ?, ?, ?, ?)"
    );
    SERVICIOS_DEMO.forEach((s) => {
      insServicio.run(s.id, s.nombre, s.descripcion, s.precio, s.minutosPromedio, s.imagen, s.activo);
    });

    const insBarbero = db.prepare(
      "INSERT INTO barberos (id, nombre, especialidad, activo) VALUES (?, ?, ?, ?)"
    );
    BARBEROS_DEMO.forEach((b) => {
      insBarbero.run(b.id, b.nombre, b.especialidad, b.activo);
    });

    const insTurno = db.prepare(
      `INSERT INTO turnos
        (numero, codigo, cliente, celular, servicio_id, barbero_id, estado, origen, hora_llegada, hora_inicio, hora_fin, pagado, metodo_pago)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    TURNOS_DEMO.forEach((t) => {
      const llegada = ahora - t.llegoHace * MINUTO;
      const inicio = t.inicioHace !== undefined ? ahora - t.inicioHace * MINUTO : null;
      const fin = t.finHace !== undefined ? ahora - t.finHace * MINUTO : null;
      insTurno.run(
        t.numero,
        codigoTurno(t.numero),
        t.cliente,
        t.celular,
        t.servicio,
        t.barbero,
        t.estado,
        t.origen,
        llegada,
        inicio,
        fin,
        t.pagado,
        t.metodoPago
      );
    });

    db.exec("COMMIT");
    return true;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

module.exports = {
  SERVICIOS_DEMO,
  BARBEROS_DEMO,
  TURNOS_DEMO,
  seedDatabase
};

if (require.main === module) {
  const { createDatabase } = require("./database");
  const config = require("../config");
  const reset = process.argv.includes("--reset");
  const store = createDatabase(config.DB_PATH, { autoSeed: false });
  seedDatabase(store.db, reset);
  store.close();
  console.log(reset ? "Base de datos reiniciada con datos demo." : "Seed verificado.");
}
