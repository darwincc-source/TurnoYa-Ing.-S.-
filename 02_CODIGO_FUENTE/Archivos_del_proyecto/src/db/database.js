const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const { METODOS_PAGO, codigoTurno } = require("../domain/turnos");
const { seedDatabase } = require("./seed");

const SCHEMA_PATH = path.join(__dirname, "schema.sql");

function mapServicio(row) {
  return {
    id: row.id,
    nombre: row.nombre,
    descripcion: row.descripcion,
    precio: Number(row.precio),
    minutosPromedio: Number(row.minutos_promedio),
    imagen: row.imagen,
    activo: row.activo === 1
  };
}

function mapBarbero(row) {
  return {
    id: row.id,
    nombre: row.nombre,
    especialidad: row.especialidad,
    activo: row.activo === 1
  };
}

function mapTurno(row) {
  return {
    numero: Number(row.numero),
    codigo: row.codigo,
    cliente: row.cliente,
    celular: row.celular,
    servicio: row.servicio_id,
    barbero: row.barbero_id,
    estado: row.estado,
    origen: row.origen,
    horaLlegada: Number(row.hora_llegada),
    horaInicio: row.hora_inicio !== null ? Number(row.hora_inicio) : null,
    horaFin: row.hora_fin !== null ? Number(row.hora_fin) : null,
    pagado: row.pagado === 1,
    metodoPago: row.metodo_pago || null,
    motivoCancelacion: row.motivo_cancelacion || null
  };
}

function mapLlamado(row) {
  return {
    id: Number(row.id),
    turnoNumero: Number(row.turno_numero),
    codigo: row.codigo,
    cliente: row.cliente,
    barbero: row.barbero_id,
    mensaje: row.mensaje,
    atendido: row.atendido === 1,
    creadoEn: Number(row.creado_en),
    atendidoEn: row.atendido_en !== null ? Number(row.atendido_en) : null
  };
}

/**
 * Crea e inicializa el repositorio SQLite de TurnoYa.
 */
function createDatabase(dbPath, options) {
  const opts = options || {};
  const db = new DatabaseSync(dbPath);
  const schemaSql = fs.readFileSync(SCHEMA_PATH, "utf8");
  db.exec(schemaSql);

  if (opts.autoSeed !== false) {
    seedDatabase(db, false);
  }

  function getServicios() {
    return db.prepare("SELECT * FROM servicios ORDER BY rowid ASC").all().map(mapServicio);
  }

  function getBarberos() {
    return db.prepare("SELECT * FROM barberos ORDER BY rowid ASC").all().map(mapBarbero);
  }

  function getTurnos() {
    return db.prepare("SELECT * FROM turnos ORDER BY numero ASC").all().map(mapTurno);
  }

  function getLlamadosPendientes() {
    return db
      .prepare(
        `SELECT l.*, t.codigo, t.cliente, t.barbero_id
         FROM llamados_personal l
         JOIN turnos t ON t.numero = l.turno_numero
         WHERE l.atendido = 0
         ORDER BY l.creado_en DESC`
      )
      .all()
      .map(mapLlamado);
  }

  function getEstadoCompleto(localInfo) {
    return {
      local: localInfo || null,
      servicios: getServicios(),
      barberos: getBarberos(),
      turnos: getTurnos(),
      llamados: getLlamadosPendientes(),
      timestamp: Date.now()
    };
  }

  function getTurno(numero) {
    const row = db.prepare("SELECT * FROM turnos WHERE numero = ?").get(numero);
    return row ? mapTurno(row) : null;
  }

  function buscarTurnosPorConsulta(consulta) {
    const limpio = String(consulta || "").trim();
    if (!limpio) return [];
    const upper = limpio.toUpperCase();
    const rows = db
      .prepare(
        `SELECT * FROM turnos
         WHERE UPPER(codigo) = ? OR celular = ?
         ORDER BY numero DESC
         LIMIT 5`
      )
      .all(upper, limpio);
    return rows.map(mapTurno);
  }

  /**
   * Regla R4: busca un turno todavía activo (en cola o en proceso) de un celular.
   */
  function buscarTurnoActivo(celular) {
    const row = db
      .prepare(
        `SELECT * FROM turnos
         WHERE celular = ? AND estado IN ('pendiente', 'proceso')
         ORDER BY numero ASC
         LIMIT 1`
      )
      .get(celular);
    return row ? mapTurno(row) : null;
  }

  function crearTurno(datos) {
    const ahora = Date.now();

    // R4 solo limita los turnos a distancia; en el mostrador decide el personal
    if (datos.origen !== "presencial") {
      const activo = buscarTurnoActivo(datos.celular);
      if (activo) {
        const err = new Error("Este celular ya tiene un turno activo: " + activo.codigo + ".");
        err.status = 409;
        throw err;
      }
    }

    db.exec("BEGIN");
    try {
      const nextRow = db.prepare("SELECT COALESCE(MAX(numero), 0) + 1 AS nextNum FROM turnos").get();
      const numero = Number(nextRow.nextNum);
      const codigo = codigoTurno(numero);

      db.prepare(
        `INSERT INTO turnos
          (numero, codigo, cliente, celular, servicio_id, barbero_id, estado, origen, hora_llegada, pagado)
         VALUES (?, ?, ?, ?, ?, ?, 'pendiente', ?, ?, 0)`
      ).run(numero, codigo, datos.cliente, datos.celular, datos.servicio, datos.barbero, datos.origen || "qr", ahora);

      db.exec("COMMIT");
      return getTurno(numero);
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  }

  function avanzarTurno(numero) {
    const turno = getTurno(numero);
    if (!turno) {
      const err = new Error("Turno no encontrado.");
      err.status = 404;
      throw err;
    }

    const ahora = Date.now();

    if (turno.estado === "pendiente") {
      const enProceso = db
        .prepare("SELECT numero FROM turnos WHERE barbero_id = ? AND estado = 'proceso'")
        .get(turno.barbero);
      if (enProceso) {
        const err = new Error("El barbero ya tiene un cliente en proceso.");
        err.status = 409;
        throw err;
      }

      db.prepare("UPDATE turnos SET estado = 'proceso', hora_inicio = ? WHERE numero = ?").run(ahora, numero);
      return getTurno(numero);
    }

    if (turno.estado === "proceso") {
      db.prepare("UPDATE turnos SET estado = 'listo', hora_fin = ? WHERE numero = ?").run(ahora, numero);
      return getTurno(numero);
    }

    const err = new Error("El turno ya fue finalizado o cancelado.");
    err.status = 400;
    throw err;
  }

  function cancelarTurno(numero, motivo) {
    const turno = getTurno(numero);
    if (!turno) {
      const err = new Error("Turno no encontrado.");
      err.status = 404;
      throw err;
    }

    if (turno.estado !== "pendiente") {
      const err = new Error("Solo se pueden cancelar turnos pendientes en cola.");
      err.status = 400;
      throw err;
    }

    const motivoFinal = typeof motivo === "string" && motivo.trim() ? motivo.trim().slice(0, 120) : "Cancelado por el usuario";
    db.prepare("UPDATE turnos SET estado = 'cancelado', motivo_cancelacion = ? WHERE numero = ?").run(
      motivoFinal,
      numero
    );
    return getTurno(numero);
  }

  function pagarTurno(numero, metodoPago) {
    if (!METODOS_PAGO.includes(metodoPago)) {
      const err = new Error("Método de pago no válido.");
      err.status = 400;
      throw err;
    }

    const turno = getTurno(numero);
    if (!turno) {
      const err = new Error("Turno no encontrado.");
      err.status = 404;
      throw err;
    }

    if (turno.estado === "cancelado") {
      const err = new Error("No se puede registrar pago en un turno cancelado.");
      err.status = 400;
      throw err;
    }

    if (turno.pagado) {
      const err = new Error("Este turno ya tiene un pago registrado.");
      err.status = 409;
      throw err;
    }

    db.prepare("UPDATE turnos SET pagado = 1, metodo_pago = ? WHERE numero = ?").run(metodoPago, numero);
    return getTurno(numero);
  }

  function crearLlamado(turnoNumero, mensaje) {
    const turno = getTurno(turnoNumero);
    if (!turno) {
      const err = new Error("Turno no encontrado.");
      err.status = 404;
      throw err;
    }

    const texto = typeof mensaje === "string" && mensaje.trim()
      ? mensaje.trim().slice(0, 160)
      : "Solicita atención del personal en el local.";

    const res = db
      .prepare("INSERT INTO llamados_personal (turno_numero, mensaje, atendido, creado_en) VALUES (?, ?, 0, ?)")
      .run(turnoNumero, texto, Date.now());

    const row = db
      .prepare(
        `SELECT l.*, t.codigo, t.cliente, t.barbero_id
         FROM llamados_personal l
         JOIN turnos t ON t.numero = l.turno_numero
         WHERE l.id = ?`
      )
      .get(Number(res.lastInsertRowid));

    return mapLlamado(row);
  }

  function atenderLlamado(id) {
    const existente = db.prepare("SELECT * FROM llamados_personal WHERE id = ?").get(id);
    if (!existente) {
      const err = new Error("Solicitud no encontrada.");
      err.status = 404;
      throw err;
    }
    db.prepare("UPDATE llamados_personal SET atendido = 1, atendido_en = ? WHERE id = ?").run(Date.now(), id);
    return { id: Number(id), atendido: true };
  }

  function actualizarBarbero(id, cambios) {
    const row = db.prepare("SELECT * FROM barberos WHERE id = ?").get(id);
    if (!row) {
      const err = new Error("Barbero no encontrado.");
      err.status = 404;
      throw err;
    }

    const activo = typeof cambios.activo === "boolean" ? (cambios.activo ? 1 : 0) : row.activo;
    const nombre = typeof cambios.nombre === "string" && cambios.nombre.trim() ? cambios.nombre.trim() : row.nombre;
    const especialidad =
      typeof cambios.especialidad === "string" && cambios.especialidad.trim()
        ? cambios.especialidad.trim()
        : row.especialidad;

    db.prepare("UPDATE barberos SET nombre = ?, especialidad = ?, activo = ? WHERE id = ?").run(
      nombre,
      especialidad,
      activo,
      id
    );
    return mapBarbero(db.prepare("SELECT * FROM barberos WHERE id = ?").get(id));
  }

  function actualizarServicio(id, cambios) {
    const row = db.prepare("SELECT * FROM servicios WHERE id = ?").get(id);
    if (!row) {
      const err = new Error("Servicio no encontrado.");
      err.status = 404;
      throw err;
    }

    const precio = cambios.precio !== undefined ? Number(cambios.precio) : Number(row.precio);
    const minutos =
      cambios.minutosPromedio !== undefined ? Number(cambios.minutosPromedio) : Number(row.minutos_promedio);

    if (!Number.isFinite(precio) || precio <= 0 || !Number.isFinite(minutos) || minutos <= 0) {
      const err = new Error("Precio y duración deben ser números mayores a 0.");
      err.status = 400;
      throw err;
    }

    db.prepare("UPDATE servicios SET precio = ?, minutos_promedio = ? WHERE id = ?").run(precio, Math.round(minutos), id);
    return mapServicio(db.prepare("SELECT * FROM servicios WHERE id = ?").get(id));
  }

  function generarCsvTurnos() {
    const rows = db
      .prepare(
        `SELECT t.codigo, t.cliente, t.celular, s.nombre AS servicio, s.precio,
                b.nombre AS barbero, t.estado, t.origen, t.hora_llegada,
                t.hora_inicio, t.hora_fin, t.pagado, t.metodo_pago, t.motivo_cancelacion
         FROM turnos t
         JOIN servicios s ON s.id = t.servicio_id
         JOIN barberos b ON b.id = t.barbero_id
         ORDER BY t.numero ASC`
      )
      .all();

    const csvCell = (val) => {
      const s = val === null || val === undefined ? "" : String(val);
      return '"' + s.replace(/"/g, '""') + '"';
    };
    const fmtHora = (ms) => (ms ? new Date(Number(ms)).toLocaleTimeString("es-PE") : "");

    const header = [
      "Código",
      "Cliente",
      "Celular",
      "Servicio",
      "Precio (S/)",
      "Barbero",
      "Estado",
      "Origen",
      "Hora Llegada",
      "Hora Inicio",
      "Hora Fin",
      "Pagado",
      "Método de Pago",
      "Motivo Cancelación"
    ]
      .map(csvCell)
      .join(",");

    const lines = rows.map((r) =>
      [
        r.codigo,
        r.cliente,
        r.celular,
        r.servicio,
        r.precio,
        r.barbero,
        r.estado,
        r.origen,
        fmtHora(r.hora_llegada),
        fmtHora(r.hora_inicio),
        fmtHora(r.hora_fin),
        r.pagado ? "Sí" : "No",
        r.metodo_pago || "",
        r.motivo_cancelacion || ""
      ]
        .map(csvCell)
        .join(",")
    );

    return "\uFEFF" + [header].concat(lines).join("\r\n");
  }

  function resetDemo() {
    seedDatabase(db, true);
  }

  function close() {
    db.close();
  }

  return {
    db,
    getServicios,
    getBarberos,
    getTurnos,
    getLlamadosPendientes,
    getEstadoCompleto,
    getTurno,
    buscarTurnosPorConsulta,
    crearTurno,
    avanzarTurno,
    cancelarTurno,
    pagarTurno,
    crearLlamado,
    atenderLlamado,
    actualizarBarbero,
    actualizarServicio,
    generarCsvTurnos,
    resetDemo,
    close
  };
}

module.exports = {
  createDatabase
};
