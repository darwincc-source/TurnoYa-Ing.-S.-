const { validarTurnoInput, calcularMetricasPanel } = require("../domain/turnos");

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(body);
}

function readBody(req, maxBytes = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let raw = "";
    let size = 0;

    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        const err = new Error("Cuerpo de solicitud demasiado grande.");
        err.status = 413;
        reject(err);
        req.destroy();
        return;
      }
      raw += chunk.toString("utf8");
    });

    req.on("end", () => {
      if (!raw.trim()) {
        resolve({});
        return;
      }
      let datos = null;
      try {
        datos = JSON.parse(raw);
      } catch {
        datos = null;
      }
      // Solo se aceptan objetos JSON: ni texto roto, ni null, ni listas
      if (datos === null || typeof datos !== "object" || Array.isArray(datos)) {
        const err = new Error("JSON inválido en el cuerpo de la solicitud.");
        err.status = 400;
        reject(err);
        return;
      }
      resolve(datos);
    });

    req.on("error", reject);
  });
}

/**
 * Crea el enrutador de la API REST y SSE de TurnoYa.
 */
function createApiRouter({ store, config, broadcast }) {
  return async function handleApi(req, res, url) {
    const method = req.method;
    const pathname = url.pathname;

    try {
      // SSE: eventos en tiempo real
      if (method === "GET" && pathname === "/api/eventos") {
        res.writeHead(200, {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache",
          Connection: "keep-alive"
        });
        res.write("event: conectado\ndata: {\"ok\":true}\n\n");
        broadcast.addClient(res);
        return true;
      }

      // Healthcheck
      if (method === "GET" && pathname === "/api/salud") {
        sendJson(res, 200, { ok: true, servicio: "TurnoYa API", timestamp: Date.now() });
        return true;
      }

      // Estado completo para sincronizar las 3 vistas
      if (method === "GET" && pathname === "/api/estado") {
        const estado = store.getEstadoCompleto(config.LOCAL_INFO);
        sendJson(res, 200, estado);
        return true;
      }

      // Consultar turno por código (A-14) o celular
      if (method === "GET" && pathname === "/api/turnos/buscar") {
        const q = url.searchParams.get("q") || "";
        const resultados = store.buscarTurnosPorConsulta(q);
        sendJson(res, 200, { resultados });
        return true;
      }

      // Crear nuevo turno (QR o presencial)
      if (method === "POST" && pathname === "/api/turnos") {
        const body = await readBody(req);
        const validacion = validarTurnoInput(body, store.getServicios(), store.getBarberos());
        if (!validacion.ok) {
          sendJson(res, 400, { error: validacion.error });
          return true;
        }
        const turno = store.crearTurno(validacion.datos);
        broadcast.emit("estado_actualizado", { tipo: "turno_creado", numero: turno.numero });
        sendJson(res, 201, { turno });
        return true;
      }

      // Avanzar turno: pendiente -> proceso -> listo
      const matchAvanzar = pathname.match(/^\/api\/turnos\/(\d+)\/avanzar$/);
      if (method === "PATCH" && matchAvanzar) {
        const numero = Number(matchAvanzar[1]);
        const turno = store.avanzarTurno(numero);
        broadcast.emit("estado_actualizado", { tipo: "turno_avanzado", numero: turno.numero });
        sendJson(res, 200, { turno });
        return true;
      }

      // Cancelar turno pendiente
      const matchCancelar = pathname.match(/^\/api\/turnos\/(\d+)\/cancelar$/);
      if (method === "PATCH" && matchCancelar) {
        const numero = Number(matchCancelar[1]);
        const body = await readBody(req);
        const turno = store.cancelarTurno(numero, body.motivo);
        broadcast.emit("estado_actualizado", { tipo: "turno_cancelado", numero: turno.numero });
        sendJson(res, 200, { turno });
        return true;
      }

      // Registrar pago del turno
      const matchPagar = pathname.match(/^\/api\/turnos\/(\d+)\/pagar$/);
      if (method === "POST" && matchPagar) {
        const numero = Number(matchPagar[1]);
        const body = await readBody(req);
        const turno = store.pagarTurno(numero, body.metodoPago);
        broadcast.emit("estado_actualizado", { tipo: "turno_pagado", numero: turno.numero });
        sendJson(res, 200, { turno });
        return true;
      }

      // Llamar al personal desde el ticket del cliente
      const matchLlamar = pathname.match(/^\/api\/turnos\/(\d+)\/llamar$/);
      if (method === "POST" && matchLlamar) {
        const numero = Number(matchLlamar[1]);
        const body = await readBody(req);
        const llamado = store.crearLlamado(numero, body.mensaje);
        broadcast.emit("estado_actualizado", { tipo: "llamado_creado", id: llamado.id });
        sendJson(res, 201, { llamado });
        return true;
      }

      // Marcar llamado al personal como atendido
      const matchAtenderLlamado = pathname.match(/^\/api\/llamados\/(\d+)\/atender$/);
      if (method === "PATCH" && matchAtenderLlamado) {
        const id = Number(matchAtenderLlamado[1]);
        const resultado = store.atenderLlamado(id);
        broadcast.emit("estado_actualizado", { tipo: "llamado_atendido", id });
        sendJson(res, 200, resultado);
        return true;
      }

      // Actualizar disponibilidad de barbero (Dueño)
      const matchBarbero = pathname.match(/^\/api\/barberos\/([a-z0-9-]+)$/i);
      if (method === "PATCH" && matchBarbero) {
        const body = await readBody(req);
        const barbero = store.actualizarBarbero(matchBarbero[1], body);
        broadcast.emit("estado_actualizado", { tipo: "barbero_actualizado", id: barbero.id });
        sendJson(res, 200, { barbero });
        return true;
      }

      // Actualizar precio o duración de servicio (Dueño)
      const matchServicio = pathname.match(/^\/api\/servicios\/([a-z0-9-]+)$/i);
      if (method === "PATCH" && matchServicio) {
        const body = await readBody(req);
        const servicio = store.actualizarServicio(matchServicio[1], body);
        broadcast.emit("estado_actualizado", { tipo: "servicio_actualizado", id: servicio.id });
        sendJson(res, 200, { servicio });
        return true;
      }

      // Métricas calculadas del panel dueño
      if (method === "GET" && pathname === "/api/metricas") {
        const metricas = calcularMetricasPanel(
          store.getTurnos(),
          store.getServicios(),
          store.getBarberos(),
          Date.now()
        );
        sendJson(res, 200, metricas);
        return true;
      }

      // Exportar reporte CSV de turnos del día
      if (method === "GET" && pathname === "/api/reporte.csv") {
        const csv = store.generarCsvTurnos();
        res.writeHead(200, {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="turnoya-reporte-hoy.csv"',
          "Cache-Control": "no-store"
        });
        res.end(csv);
        return true;
      }

      // Verificar PIN de rol (Barbero / Dueño)
      if (method === "POST" && pathname === "/api/auth/verificar") {
        const body = await readBody(req);
        const rol = body.rol;
        const pin = String(body.pin || "").trim();
        const esperado = config.PINES_DEMO[rol];
        if (!esperado) {
          sendJson(res, 400, { ok: false, error: "Rol no reconocido." });
          return true;
        }
        if (pin !== esperado) {
          sendJson(res, 401, { ok: false, error: "PIN incorrecto." });
          return true;
        }
        sendJson(res, 200, { ok: true, rol });
        return true;
      }

      // Reiniciar datos de demostración
      if (method === "POST" && pathname === "/api/demo/reset") {
        store.resetDemo();
        broadcast.emit("estado_actualizado", { tipo: "demo_reiniciada" });
        sendJson(res, 200, { ok: true });
        return true;
      }

      sendJson(res, 404, { error: "Endpoint no encontrado." });
      return true;
    } catch (err) {
      const status = err.status || 500;
      sendJson(res, status, { error: err.message || "Error interno del servidor." });
      return true;
    }
  };
}

module.exports = {
  createApiRouter
};
