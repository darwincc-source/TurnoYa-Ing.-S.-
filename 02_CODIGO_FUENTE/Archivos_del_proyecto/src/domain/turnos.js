/**
 * TurnoYa · Lógica de dominio pura (compartida entre Backend Node.js y Frontend).
 * No depende del DOM ni de base de datos, permitiendo pruebas unitarias directas.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.TurnoYaLogica = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const MINUTO = 60 * 1000;
  const METODOS_PAGO = ["Yape", "Plin", "Tarjeta", "Efectivo"];
  const ESTADOS_VALIDOS = ["pendiente", "proceso", "listo", "cancelado"];
  const UMBRAL_SUGERENCIA_MIN = 30;

  /**
   * Formatea un número de turno en código legible (ej. 5 -> "A-05").
   * @param {number} numero
   * @returns {string}
   */
  function codigoTurno(numero) {
    return "A-" + String(numero).padStart(2, "0");
  }

  /**
   * Formatea un monto numérico en soles peruanos.
   * @param {number} monto
   * @returns {string}
   */
  function soles(monto) {
    const n = Number(monto) || 0;
    return Number.isInteger(n) ? "S/ " + n : "S/ " + n.toFixed(2);
  }

  /**
   * Calcula minutos transcurridos desde un timestamp (Unix ms).
   * @param {number} timestampMs
   * @param {number} [ahora]
   * @returns {number}
   */
  function minutosDesde(timestampMs, ahora) {
    const ref = typeof ahora === "number" ? ahora : Date.now();
    if (!timestampMs) return 0;
    return Math.max(0, Math.floor((ref - timestampMs) / MINUTO));
  }

  /**
   * Filtra los turnos de un barbero en un estado dado.
   */
  function turnosDe(turnos, barberoId, estadoTurno) {
    return turnos.filter(function (t) {
      return t.barbero === barberoId && t.estado === estadoTurno;
    });
  }

  /**
   * Determina si un turno en proceso ha excedido la duración promedio de su servicio.
   */
  function estaDemorado(turno, servicios, ahora) {
    if (!turno || turno.estado !== "proceso" || !turno.horaInicio) {
      return false;
    }
    const servicio = servicios.find(function (s) {
      return s.id === turno.servicio;
    });
    if (!servicio) return false;
    return minutosDesde(turno.horaInicio, ahora) > servicio.minutosPromedio;
  }

  /**
   * Calcula los minutos restantes estimados de un turno actualmente en proceso.
   */
  function minutosRestantes(turno, servicios, ahora) {
    if (!turno || !turno.horaInicio) return 0;
    const servicio = servicios.find(function (s) {
      return s.id === turno.servicio;
    });
    if (!servicio) return 0;
    const restante = servicio.minutosPromedio - minutosDesde(turno.horaInicio, ahora);
    return Math.max(restante, 0);
  }

  /**
   * Calcula la espera total estimada (en minutos) para un cliente nuevo con un barbero.
   */
  function esperaDeBarbero(barberoId, turnos, servicios, ahora) {
    let total = 0;

    turnosDe(turnos, barberoId, "proceso").forEach(function (t) {
      total += minutosRestantes(t, servicios, ahora);
    });

    turnosDe(turnos, barberoId, "pendiente").forEach(function (t) {
      const s = servicios.find(function (item) {
        return item.id === t.servicio;
      });
      if (s) total += s.minutosPromedio;
    });

    return total;
  }

  /**
   * Calcula cuántas personas están delante del turno y los minutos aproximados de espera.
   */
  function situacionDeTurno(turno, turnos, servicios, ahora) {
    if (!turno || turno.estado !== "pendiente") {
      return { personas: 0, minutos: 0 };
    }

    let personas = 0;
    let minutos = 0;

    turnosDe(turnos, turno.barbero, "proceso").forEach(function (t) {
      personas += 1;
      minutos += minutosRestantes(t, servicios, ahora);
    });

    turnosDe(turnos, turno.barbero, "pendiente").forEach(function (t) {
      if (t.numero < turno.numero) {
        personas += 1;
        const s = servicios.find(function (item) {
          return item.id === t.servicio;
        });
        if (s) minutos += s.minutosPromedio;
      }
    });

    return { personas: personas, minutos: minutos };
  }

  /**
   * Flujo alternativo 3a: si el barbero elegido supera el umbral de espera,
   * sugiere el barbero activo con menor tiempo de espera.
   */
  function sugerirMejorBarbero(barberoId, barberos, turnos, servicios, ahora) {
    const esperaElegido = esperaDeBarbero(barberoId, turnos, servicios, ahora);
    if (esperaElegido <= UMBRAL_SUGERENCIA_MIN) {
      return null;
    }

    let mejor = null;
    barberos
      .filter(function (b) {
        return b.activo;
      })
      .forEach(function (b) {
        const e = esperaDeBarbero(b.id, turnos, servicios, ahora);
        if (mejor === null || e < mejor.espera) {
          mejor = { id: b.id, nombre: b.nombre, espera: e };
        }
      });

    if (!mejor || mejor.id === barberoId || mejor.espera >= esperaElegido) {
      return null;
    }

    return {
      esperaElegido: esperaElegido,
      mejorBarbero: mejor
    };
  }

  /**
   * Valida los datos de creación de un turno.
   * Devuelve { ok: true, datos } o { ok: false, error }.
   */
  function validarTurnoInput(input, servicios, barberos) {
    const cliente = typeof input.cliente === "string" ? input.cliente.trim() : "";
    const celular = typeof input.celular === "string" ? input.celular.trim() : "";
    const servicioId = typeof input.servicio === "string" ? input.servicio.trim() : "";
    const barberoId = typeof input.barbero === "string" ? input.barbero.trim() : "";
    const origen = input.origen === "presencial" ? "presencial" : "qr";

    if (cliente.length < 2 || cliente.length > 60) {
      return { ok: false, error: "Ingresa un nombre válido (entre 2 y 60 caracteres)." };
    }

    if (!/^9\d{8}$/.test(celular)) {
      return { ok: false, error: "El celular debe tener 9 dígitos y empezar con 9." };
    }

    const servicio = servicios.find(function (s) {
      return s.id === servicioId && s.activo !== false;
    });
    if (!servicio) {
      return { ok: false, error: "El servicio seleccionado no está disponible." };
    }

    const barbero = barberos.find(function (b) {
      return b.id === barberoId && b.activo !== false;
    });
    if (!barbero) {
      return { ok: false, error: "El barbero seleccionado no está disponible en este momento." };
    }

    return {
      ok: true,
      datos: {
        cliente: cliente,
        celular: celular,
        servicio: servicioId,
        barbero: barberoId,
        origen: origen
      }
    };
  }

  /**
   * Calcula los KPIs, conteos por servicio, ranking de barberos y desglose de pagos
   * para el panel del dueño.
   */
  function calcularMetricasPanel(turnos, servicios, barberos, ahora) {
    const atendidos = turnos.filter(function (t) {
      return t.estado === "listo";
    });
    const enCola = turnos.filter(function (t) {
      return t.estado === "pendiente";
    }).length;
    const cancelados = turnos.filter(function (t) {
      return t.estado === "cancelado";
    }).length;

    let ventas = 0;
    const porMetodo = { Yape: 0, Plin: 0, Tarjeta: 0, Efectivo: 0 };

    turnos.forEach(function (t) {
      if (t.pagado && t.estado !== "cancelado") {
        const s = servicios.find(function (item) {
          return item.id === t.servicio;
        });
        if (s) {
          ventas += s.precio;
          if (t.metodoPago && Object.prototype.hasOwnProperty.call(porMetodo, t.metodoPago)) {
            porMetodo[t.metodoPago] += s.precio;
          }
        }
      }
    });

    const conInicio = turnos.filter(function (t) {
      return t.horaInicio !== null && t.horaInicio !== undefined && t.estado !== "cancelado";
    });
    let sumaEspera = 0;
    conInicio.forEach(function (t) {
      sumaEspera += Math.max(0, (t.horaInicio - t.horaLlegada) / MINUTO);
    });
    const esperaPromedio = conInicio.length > 0 ? Math.round(sumaEspera / conInicio.length) : 0;

    const conteoServicios = servicios.map(function (s) {
      const veces = turnos.filter(function (t) {
        return t.servicio === s.id && t.estado !== "cancelado";
      }).length;
      return { id: s.id, nombre: s.nombre, valor: veces };
    });
    conteoServicios.sort(function (a, b) {
      return b.valor - a.valor;
    });

    const rankingBarberos = barberos.map(function (b) {
      const hechos = atendidos.filter(function (t) {
        return t.barbero === b.id && t.horaFin && t.horaInicio;
      });
      let suma = 0;
      hechos.forEach(function (t) {
        suma += Math.max(0, (t.horaFin - t.horaInicio) / MINUTO);
      });
      const promedio = hechos.length > 0 ? Math.round(suma / hechos.length) : 0;
      return {
        id: b.id,
        nombre: b.nombre + " (" + hechos.length + ")",
        atendidos: hechos.length,
        valor: promedio
      };
    });
    rankingBarberos.sort(function (a, b) {
      if (a.valor === 0 && b.valor === 0) return b.atendidos - a.atendidos;
      if (a.valor === 0) return 1;
      if (b.valor === 0) return -1;
      return a.valor - b.valor;
    });

    const demorados = turnos.filter(function (t) {
      return estaDemorado(t, servicios, ahora);
    });

    return {
      atendidosCount: atendidos.length,
      enColaCount: enCola,
      canceladosCount: cancelados,
      ventas: ventas,
      porMetodo: porMetodo,
      esperaPromedio: esperaPromedio,
      conteoServicios: conteoServicios,
      rankingBarberos: rankingBarberos,
      demorados: demorados
    };
  }

  return {
    MINUTO: MINUTO,
    METODOS_PAGO: METODOS_PAGO,
    ESTADOS_VALIDOS: ESTADOS_VALIDOS,
    UMBRAL_SUGERENCIA_MIN: UMBRAL_SUGERENCIA_MIN,
    codigoTurno: codigoTurno,
    soles: soles,
    minutosDesde: minutosDesde,
    turnosDe: turnosDe,
    estaDemorado: estaDemorado,
    minutosRestantes: minutosRestantes,
    esperaDeBarbero: esperaDeBarbero,
    situacionDeTurno: situacionDeTurno,
    sugerirMejorBarbero: sugerirMejorBarbero,
    validarTurnoInput: validarTurnoInput,
    calcularMetricasPanel: calcularMetricasPanel
  };
});
