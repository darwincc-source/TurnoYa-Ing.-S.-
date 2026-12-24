/**
 * TurnoYa · Cliente HTTP + SSE para comunicación con el backend Node.js/SQLite.
 */
(function (global) {
  "use strict";

  async function requestJson(url, options) {
    const opts = options || {};
    const headers = Object.assign({ "Content-Type": "application/json" }, opts.headers || {});
    const res = await fetch(url, Object.assign({}, opts, { headers }));
    const data = await res.json().catch(function () {
      return {};
    });

    if (!res.ok) {
      const error = new Error(data.error || "Error de comunicación con el servidor.");
      error.status = res.status;
      throw error;
    }
    return data;
  }

  const TurnoYaAPI = {
    obtenerEstado: function () {
      return requestJson("/api/estado");
    },

    buscarTurno: function (consulta) {
      return requestJson("/api/turnos/buscar?q=" + encodeURIComponent(consulta));
    },

    crearTurno: function (datos) {
      return requestJson("/api/turnos", {
        method: "POST",
        body: JSON.stringify(datos)
      });
    },

    avanzarTurno: function (numero) {
      return requestJson("/api/turnos/" + numero + "/avanzar", {
        method: "PATCH"
      });
    },

    cancelarTurno: function (numero, motivo) {
      return requestJson("/api/turnos/" + numero + "/cancelar", {
        method: "PATCH",
        body: JSON.stringify({ motivo: motivo || "Cancelado" })
      });
    },

    pagarTurno: function (numero, metodoPago) {
      return requestJson("/api/turnos/" + numero + "/pagar", {
        method: "POST",
        body: JSON.stringify({ metodoPago: metodoPago })
      });
    },

    llamarPersonal: function (numero, mensaje) {
      return requestJson("/api/turnos/" + numero + "/llamar", {
        method: "POST",
        body: JSON.stringify({ mensaje: mensaje })
      });
    },

    atenderLlamado: function (id) {
      return requestJson("/api/llamados/" + id + "/atender", {
        method: "PATCH"
      });
    },

    actualizarBarbero: function (id, cambios) {
      return requestJson("/api/barberos/" + id, {
        method: "PATCH",
        body: JSON.stringify(cambios)
      });
    },

    actualizarServicio: function (id, cambios) {
      return requestJson("/api/servicios/" + id, {
        method: "PATCH",
        body: JSON.stringify(cambios)
      });
    },

    verificarPin: function (rol, pin) {
      return requestJson("/api/auth/verificar", {
        method: "POST",
        body: JSON.stringify({ rol: rol, pin: pin })
      });
    },

    reiniciarDemo: function () {
      return requestJson("/api/demo/reset", {
        method: "POST"
      });
    },

    conectarEventos: function (onUpdate, onStatusChange) {
      if (typeof EventSource === "undefined") return null;
      const es = new EventSource("/api/eventos");

      es.addEventListener("conectado", function () {
        if (onStatusChange) onStatusChange(true);
      });

      es.addEventListener("estado_actualizado", function () {
        if (onUpdate) onUpdate();
      });

      es.onerror = function () {
        if (onStatusChange) onStatusChange(false);
      };

      return es;
    }
  };

  global.TurnoYaAPI = TurnoYaAPI;
})(window);
