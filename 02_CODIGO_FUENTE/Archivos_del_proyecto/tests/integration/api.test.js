const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const net = require("node:net");
const os = require("node:os");
const path = require("node:path");

const { createApp } = require("../../server");

describe("TurnoYa · Pruebas de Integración API + SQLite", () => {
  let app;
  let baseUrl;
  let tmpDir;

  before(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "turnoya-test-"));
    const dbPath = path.join(tmpDir, "test.db");
    app = createApp({ PORT: 0, HOST: "127.0.0.1", DB_PATH: dbPath });
    const info = await app.start();
    baseUrl = info.url;
  });

  after(async () => {
    await app.stop();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("GET /api/salud y GET /api/estado devuelven datos iniciales de SQLite", async () => {
    const salud = await fetch(`${baseUrl}/api/salud`).then((r) => r.json());
    assert.equal(salud.ok, true);

    const estado = await fetch(`${baseUrl}/api/estado`).then((r) => r.json());
    assert.equal(estado.servicios.length, 5);
    assert.equal(estado.barberos.length, 3);
    assert.equal(estado.turnos.length, 13);
  });

  it("flujo completo de turno: crear, consultar, avanzar, pagar y exportar CSV", async () => {
    // 1. Crear turno para Luis (quien no tiene nadie en proceso inicialmente)
    const crearRes = await fetch(`${baseUrl}/api/turnos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cliente: "Valeria Test",
        celular: "987654321",
        servicio: "degradado",
        barbero: "luis",
        origen: "qr"
      })
    });
    assert.equal(crearRes.status, 201);
    const { turno } = await crearRes.json();
    assert.equal(turno.codigo, "A-14");
    assert.equal(turno.estado, "pendiente");

    // 2. Consultar por celular
    const buscarRes = await fetch(`${baseUrl}/api/turnos/buscar?q=987654321`).then((r) => r.json());
    assert.equal(buscarRes.resultados.length, 1);
    assert.equal(buscarRes.resultados[0].codigo, "A-14");

    // 3. Llamar al personal y marcar atendido
    const llamarRes = await fetch(`${baseUrl}/api/turnos/${turno.numero}/llamar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mensaje: "Consulta en recepción" })
    });
    assert.equal(llamarRes.status, 201);
    const { llamado } = await llamarRes.json();

    const atenderRes = await fetch(`${baseUrl}/api/llamados/${llamado.id}/atender`, { method: "PATCH" });
    assert.equal(atenderRes.status, 200);

    // 4. Avanzar pendiente -> proceso -> listo
    const procRes = await fetch(`${baseUrl}/api/turnos/${turno.numero}/avanzar`, { method: "PATCH" });
    assert.equal(procRes.status, 200);
    assert.equal((await procRes.json()).turno.estado, "proceso");

    const listoRes = await fetch(`${baseUrl}/api/turnos/${turno.numero}/avanzar`, { method: "PATCH" });
    assert.equal(listoRes.status, 200);
    assert.equal((await listoRes.json()).turno.estado, "listo");

    // 5. Registrar pago con Yape y verificar rechazo de doble pago
    const pagoRes = await fetch(`${baseUrl}/api/turnos/${turno.numero}/pagar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ metodoPago: "Yape" })
    });
    assert.equal(pagoRes.status, 200);
    assert.equal((await pagoRes.json()).turno.pagado, true);

    const doblePago = await fetch(`${baseUrl}/api/turnos/${turno.numero}/pagar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ metodoPago: "Plin" })
    });
    assert.equal(doblePago.status, 409);

    // 6. Exportar CSV incluye el nuevo turno
    const csv = await fetch(`${baseUrl}/api/reporte.csv`).then((r) => r.text());
    assert.ok(csv.includes("A-14"));
    assert.ok(csv.includes("Valeria Test"));
  });

  it("impide iniciar un segundo turno simultáneo para el mismo barbero (409 Conflict)", async () => {
    // Juan ya tiene al turno 9 en proceso en los datos iniciales
    const res = await fetch(`${baseUrl}/api/turnos/13/avanzar`, { method: "PATCH" });
    assert.equal(res.status, 409);
  });

  it("permite cancelar un turno pendiente y rechaza cancelar un turno ya listo", async () => {
    const crear = await fetch(`${baseUrl}/api/turnos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cliente: "Cliente Cancelar",
        celular: "911222333",
        servicio: "barba",
        barbero: "luis"
      })
    }).then((r) => r.json());

    const cancel = await fetch(`${baseUrl}/api/turnos/${crear.turno.numero}/cancelar`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ motivo: "Salió de viaje" })
    });
    assert.equal(cancel.status, 200);
    assert.equal((await cancel.json()).turno.estado, "cancelado");

    const cancelListo = await fetch(`${baseUrl}/api/turnos/1/cancelar`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ motivo: "Prueba" })
    });
    assert.equal(cancelListo.status, 400);
  });

  it("verifica PIN de roles y actualiza configuración de barbero y servicio", async () => {
    const pinMal = await fetch(`${baseUrl}/api/auth/verificar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rol: "dueno", pin: "0000" })
    });
    assert.equal(pinMal.status, 401);

    const pinOk = await fetch(`${baseUrl}/api/auth/verificar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rol: "dueno", pin: "2026" })
    });
    assert.equal(pinOk.status, 200);

    const updBarb = await fetch(`${baseUrl}/api/barberos/luis`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activo: false })
    }).then((r) => r.json());
    assert.equal(updBarb.barbero.activo, false);

    const updServ = await fetch(`${baseUrl}/api/servicios/corte`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ precio: 18, minutosPromedio: 22 })
    }).then((r) => r.json());
    assert.equal(updServ.servicio.precio, 18);
    assert.equal(updServ.servicio.minutosPromedio, 22);
  });

  it("R4: rechaza un segundo turno a distancia con el mismo celular y lo permite en mostrador", async () => {
    const pedir = (origen) =>
      fetch(`${baseUrl}/api/turnos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cliente: "Rosa Repetida",
          celular: "955555555",
          servicio: "barba",
          barbero: "juan",
          origen
        })
      });

    const primero = await pedir("qr");
    assert.equal(primero.status, 201);

    const segundo = await pedir("qr");
    assert.equal(segundo.status, 409);

    const enMostrador = await pedir("presencial");
    assert.equal(enMostrador.status, 201);
  });

  it("responde 400 a cuerpos JSON que no son un objeto (null, lista o texto roto)", async () => {
    for (const cuerpo of ["null", "[1,2]", "{mal"]) {
      const res = await fetch(`${baseUrl}/api/turnos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: cuerpo
      });
      assert.equal(res.status, 400);
    }
  });

  it("sigue en pie después de recibir una URL malformada", async () => {
    const { port } = new URL(baseUrl);
    const respuesta = await new Promise((resolve, reject) => {
      const socket = net.connect(Number(port), "127.0.0.1", () => {
        socket.write("GET // HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n");
      });
      let texto = "";
      socket.on("data", (parte) => {
        texto += parte;
      });
      socket.on("close", () => resolve(texto));
      socket.on("error", reject);
    });
    assert.match(respuesta, /^HTTP\/1\.1 400/);

    const salud = await fetch(`${baseUrl}/api/salud`);
    assert.equal(salud.status, 200);
  });

  it("transmite por SSE el aviso de turno creado a las pantallas conectadas", async () => {
    const control = new AbortController();
    const canal = await fetch(`${baseUrl}/api/eventos`, { signal: control.signal });
    const lector = canal.body.getReader();
    const deco = new TextDecoder();

    await fetch(`${baseUrl}/api/turnos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cliente: "Aviso Vivo", celular: "944444444", servicio: "corte", barbero: "pedro" })
    });

    let recibido = "";
    while (!recibido.includes("turno_creado")) {
      const { value, done } = await lector.read();
      if (done) break;
      recibido += deco.decode(value);
    }
    control.abort();
    assert.match(recibido, /event: estado_actualizado/);
    assert.match(recibido, /turno_creado/);
  });
});
