const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

const {
  MINUTO,
  codigoTurno,
  soles,
  estaDemorado,
  minutosRestantes,
  esperaDeBarbero,
  situacionDeTurno,
  sugerirMejorBarbero,
  validarTurnoInput,
  calcularMetricasPanel
} = require("../../src/domain/turnos");

const SERVICIOS = [
  { id: "corte", nombre: "Corte clásico", precio: 15, minutosPromedio: 20, activo: true },
  { id: "degradado", nombre: "Degradado", precio: 20, minutosPromedio: 30, activo: true },
  { id: "barba", nombre: "Perfilado de barba", precio: 10, minutosPromedio: 15, activo: true }
];

const BARBEROS = [
  { id: "juan", nombre: "Juan", activo: true },
  { id: "pedro", nombre: "Pedro", activo: true },
  { id: "luis", nombre: "Luis", activo: false }
];

describe("TurnoYa · Pruebas Unitarias de Lógica de Dominio", () => {
  it("formatea códigos de turno y montos en soles", () => {
    assert.equal(codigoTurno(1), "A-01");
    assert.equal(codigoTurno(14), "A-14");
    assert.equal(soles(15), "S/ 15");
    assert.equal(soles(15.5), "S/ 15.50");
  });

  it("detecta correctamente cuando un turno en proceso excede el promedio", () => {
    const ahora = 1_700_000_000_000;
    const enTiempo = {
      numero: 1,
      servicio: "corte",
      estado: "proceso",
      horaInicio: ahora - 10 * MINUTO
    };
    const demorado = {
      numero: 2,
      servicio: "corte",
      estado: "proceso",
      horaInicio: ahora - 25 * MINUTO
    };
    const pendiente = {
      numero: 3,
      servicio: "corte",
      estado: "pendiente",
      horaInicio: null
    };

    assert.equal(estaDemorado(enTiempo, SERVICIOS, ahora), false);
    assert.equal(estaDemorado(demorado, SERVICIOS, ahora), true);
    assert.equal(estaDemorado(pendiente, SERVICIOS, ahora), false);
    assert.equal(minutosRestantes(enTiempo, SERVICIOS, ahora), 10);
    assert.equal(minutosRestantes(demorado, SERVICIOS, ahora), 0);
  });

  it("calcula espera total del barbero y posición en cola excluyendo cancelados", () => {
    const ahora = 1_700_000_000_000;
    const turnos = [
      { numero: 1, barbero: "juan", servicio: "corte", estado: "proceso", horaInicio: ahora - 5 * MINUTO }, // 15 min restantes
      { numero: 2, barbero: "juan", servicio: "degradado", estado: "pendiente" }, // +30 min
      { numero: 3, barbero: "juan", servicio: "barba", estado: "cancelado" }, // ignorado
      { numero: 4, barbero: "juan", servicio: "barba", estado: "pendiente" } // turno objetivo
    ];

    // Espera para alguien nuevo: 15 + 30 + 15 = 60 min
    assert.equal(esperaDeBarbero("juan", turnos, SERVICIOS, ahora), 60);

    // Situación del turno 4: 2 personas delante (turno 1 en proceso y turno 2 pendiente), 15 + 30 = 45 min
    const sit = situacionDeTurno(turnos[3], turnos, SERVICIOS, ahora);
    assert.deepEqual(sit, { personas: 2, minutos: 45 });
  });

  it("sugiere un barbero activo con menor espera cuando el elegido supera 30 min", () => {
    const ahora = 1_700_000_000_000;
    const turnos = [
      { numero: 1, barbero: "pedro", servicio: "degradado", estado: "pendiente" },
      { numero: 2, barbero: "pedro", servicio: "corte", estado: "pendiente" } // espera Pedro = 50 min
    ];

    const sug = sugerirMejorBarbero("pedro", BARBEROS, turnos, SERVICIOS, ahora);
    assert.ok(sug);
    assert.equal(sug.esperaElegido, 50);
    assert.equal(sug.mejorBarbero.id, "juan");
    assert.equal(sug.mejorBarbero.espera, 0);

    // No sugiere a luis porque está inactivo, ni sugiere si el elegido tiene <= 30 min
    assert.equal(sugerirMejorBarbero("juan", BARBEROS, turnos, SERVICIOS, ahora), null);
  });

  it("valida datos de creación de turno (nombre, celular peruano, servicio y barbero activos)", () => {
    const ok = validarTurnoInput(
      { cliente: "  Carlos Pérez ", celular: "951234567", servicio: "corte", barbero: "juan" },
      SERVICIOS,
      BARBEROS
    );
    assert.equal(ok.ok, true);
    assert.equal(ok.datos.cliente, "Carlos Pérez");
    assert.equal(ok.datos.origen, "qr");

    const malCelular = validarTurnoInput(
      { cliente: "Carlos", celular: "123456789", servicio: "corte", barbero: "juan" },
      SERVICIOS,
      BARBEROS
    );
    assert.equal(malCelular.ok, false);

    const barberoInactivo = validarTurnoInput(
      { cliente: "Carlos", celular: "951234567", servicio: "corte", barbero: "luis" },
      SERVICIOS,
      BARBEROS
    );
    assert.equal(barberoInactivo.ok, false);
  });

  it("calcula métricas del panel del dueño (ventas, métodos de pago, espera promedio y demoras)", () => {
    const ahora = 1_700_000_000_000;
    const turnos = [
      {
        numero: 1,
        barbero: "juan",
        servicio: "corte",
        estado: "listo",
        horaLlegada: ahora - 60 * MINUTO,
        horaInicio: ahora - 55 * MINUTO, // espera 5 min
        horaFin: ahora - 35 * MINUTO, // duración 20 min
        pagado: true,
        metodoPago: "Yape"
      },
      {
        numero: 2,
        barbero: "pedro",
        servicio: "degradado",
        estado: "listo",
        horaLlegada: ahora - 50 * MINUTO,
        horaInicio: ahora - 40 * MINUTO, // espera 10 min
        horaFin: ahora - 10 * MINUTO, // duración 30 min
        pagado: true,
        metodoPago: "Efectivo"
      },
      {
        numero: 3,
        barbero: "juan",
        servicio: "corte",
        estado: "proceso",
        horaLlegada: ahora - 30 * MINUTO,
        horaInicio: ahora - 25 * MINUTO, // espera 5 min, demorado (25 > 20)
        pagado: false
      },
      {
        numero: 4,
        barbero: "pedro",
        servicio: "barba",
        estado: "cancelado",
        horaLlegada: ahora - 15 * MINUTO,
        pagado: true,
        metodoPago: "Yape"
      }
    ];

    const m = calcularMetricasPanel(turnos, SERVICIOS, BARBEROS, ahora);
    assert.equal(m.atendidosCount, 2);
    assert.equal(m.canceladosCount, 1);
    assert.equal(m.ventas, 35); // 15 + 20 (el cancelado no suma)
    assert.equal(m.porMetodo.Yape, 15);
    assert.equal(m.porMetodo.Efectivo, 20);
    assert.equal(m.esperaPromedio, 7); // Math.round((5 + 10 + 5) / 3)
    assert.equal(m.demorados.length, 1);
    assert.equal(m.demorados[0].numero, 3);
  });
});
