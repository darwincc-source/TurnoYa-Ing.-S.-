/**
 * TurnoYa · Validación de extremo a extremo (navegador real).
 * Recorre el sistema como lo haría un cliente, un barbero y el dueño,
 * comprueba cada criterio de aceptación y guarda las capturas.
 *
 * Uso (desde esta carpeta):
 *   npm install playwright
 *   npx playwright install chromium
 *   node validacion_e2e.js
 *
 * Requiere Node.js 22.5 o superior. Usa una base de datos temporal: no toca la del proyecto.
 */
const { chromium } = require("playwright");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const APP = path.join(__dirname, "..", "..", "02_CODIGO_FUENTE", "Archivos_del_proyecto");
const CAPTURAS = path.join(__dirname, "..", "Capturas");
const { createApp } = require(path.join(APP, "server.js"));

const resultados = [];

async function escenario(id, requisitos, titulo, accion) {
  const inicio = Date.now();
  try {
    const detalle = await accion();
    resultados.push({ id, requisitos, titulo, ok: true, detalle: detalle || "", ms: Date.now() - inicio });
  } catch (err) {
    resultados.push({ id, requisitos, titulo, ok: false, detalle: err.message.split("\n")[0], ms: Date.now() - inicio });
  }
  const r = resultados[resultados.length - 1];
  console.log(`${r.ok ? "PASA " : "FALLA"} ${r.id} ${r.titulo} — ${r.detalle}`);
}

function exigir(condicion, mensaje) {
  if (!condicion) throw new Error(mensaje);
}

async function main() {
  fs.mkdirSync(CAPTURAS, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "turnoya-e2e-"));
  const dbPath = path.join(tmp, "e2e.db");
  let app = createApp({ PORT: 0, HOST: "127.0.0.1", DB_PATH: dbPath });
  let { url } = await app.start();

  const api = (metodo, ruta, cuerpo) =>
    fetch(url + ruta, {
      method: metodo,
      headers: { "Content-Type": "application/json" },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined
    }).then(async (r) => ({ status: r.status, datos: await r.json() }));

  const navegador = await chromium.launch({ executablePath: process.env.CH || undefined });
  const preparar = process.env.FUENTES ? require(process.env.FUENTES) : async () => {};

  const ctxCliente = await navegador.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: "es-PE", isMobile: true, hasTouch: true
  });
  const ctxPc = await navegador.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5, locale: "es-PE" });
  await preparar(ctxCliente);
  await preparar(ctxPc);

  const errores = [];
  const cliente = await ctxCliente.newPage();
  const barbero = await ctxPc.newPage();
  const dueno = await ctxPc.newPage();
  for (const p of [cliente, barbero, dueno]) {
    p.on("pageerror", (e) => errores.push(e.message));
    p.on("dialog", (d) => d.accept());
  }

  const foto = (pagina, nombre, opciones) =>
    pagina.screenshot(Object.assign({ path: path.join(CAPTURAS, nombre) }, opciones || {}));
  const fotoDe = async (pagina, selector, nombre) => {
    await pagina.evaluate(() => {
      document.querySelector(".barra").style.position = "static";
    });
    await pagina.locator(selector).screenshot({ path: path.join(CAPTURAS, nombre) });
    await pagina.evaluate(() => {
      document.querySelector(".barra").style.position = "";
    });
  };

  // ------------------------------------------------- CLIENTE
  await escenario("EV-01", "RF-01, RF-02", "El cliente ve la espera de cada barbero y los servicios con precio", async () => {
    await cliente.goto(url + "/#cliente");
    await cliente.waitForSelector("#lista-espera li .minutos");
    exigir((await cliente.locator("#lista-espera li").count()) === 3, "deben verse 3 barberos");
    exigir((await cliente.locator(".servicio .precio").count()) === 5, "deben verse 5 servicios con precio");
    const luis = await cliente.locator("#lista-espera li", { hasText: "Luis" }).innerText();
    exigir(/Libre ahora/.test(luis), "Luis debe figurar libre");
    await foto(cliente, "01_cliente_inicio_movil.png");
    const pc = await ctxPc.newPage();
    await pc.goto(url + "/#cliente");
    await pc.waitForSelector("#lista-espera li .minutos");
    await foto(pc, "02_cliente_inicio_pc.png");
    await fotoDe(pc, ".bloque-espera", "03_cliente_espera_por_barbero.png");
    await pc.locator(".servicio img").last().scrollIntoViewIfNeeded();
    await pc.waitForTimeout(400);
    await fotoDe(pc, "#vista-cliente > section:nth-of-type(3)", "04_cliente_servicios.png");
    await pc.close();
    return "3 barberos y 5 servicios; Luis figura libre";
  });

  await escenario("EV-02", "RF-04", "Si la espera supera 30 min se sugiere otro barbero", async () => {
    await cliente.selectOption("#f-barbero", "pedro");
    const texto = await cliente.locator("#sugerencia").innerText();
    exigir(/Luis te atiende en 0 min/.test(texto), "debe sugerir a Luis: " + texto);
    await cliente.fill("#f-nombre", "Carlos");
    await cliente.fill("#f-celular", "987654321");
    await fotoDe(cliente, "#separar", "05_cliente_formulario_sugerencia.png");
    await cliente.click("#cambiar-barbero");
    exigir((await cliente.inputValue("#f-barbero")) === "luis", "debe cambiar a Luis");
    return texto.replace(/\s*\n\s*/g, " ");
  });

  await escenario("EV-03", "RF-03", "Datos inválidos se rechazan con un mensaje claro", async () => {
    await cliente.fill("#f-celular", "12345");
    await cliente.click("#form-turno button[type=submit]");
    const texto = await cliente.locator("#form-error").innerText();
    exigir(/9 dígitos/.test(texto), "debe explicar el formato del celular");
    await fotoDe(cliente, "#form-turno", "06_cliente_error_validacion.png");
    return texto;
  });

  let codigo = "";
  await escenario("EV-04", "RF-03, RF-06", "El cliente separa su turno y recibe su ticket", async () => {
    await cliente.fill("#f-celular", "987654321");
    await cliente.selectOption("#f-servicio", "degradado");
    await cliente.click("#form-turno button[type=submit]");
    await cliente.waitForSelector("#mi-turno:not([hidden])");
    codigo = await cliente.locator("#t-numero").innerText();
    exigir(codigo === "A-14", "se esperaba A-14 y salió " + codigo);
    exigir((await cliente.locator("#t-estado").innerText()) === "En cola", "debe quedar En cola");
    await fotoDe(cliente, "#mi-turno", "07_cliente_ticket.png");
    return "ticket " + codigo + ", estado En cola";
  });

  await escenario("EV-05", "RF-05", "El mismo celular no puede separar un segundo turno a distancia", async () => {
    await cliente.fill("#f-nombre", "Carlos");
    await cliente.fill("#f-celular", "987654321");
    await cliente.click("#form-turno button[type=submit]");
    await cliente.waitForSelector("#form-error:not([hidden])");
    const texto = await cliente.locator("#form-error").innerText();
    exigir(/ya tiene un turno activo/.test(texto), texto);
    await fotoDe(cliente, "#form-turno", "08_cliente_turno_repetido.png");
    return texto;
  });

  await escenario("EV-06", "RF-06", "Otro cliente recupera su ticket con código o celular", async () => {
    const otro = await ctxPc.newPage();
    await otro.goto(url + "/#cliente");
    await otro.waitForSelector(".servicio");
    await otro.fill("#q-turno", "a-12");
    await otro.click("#form-buscar-turno button");
    await otro.waitForSelector("#mi-turno:not([hidden])");
    exigir((await otro.locator("#t-numero").innerText()) === "A-12", "debe abrir A-12");
    const antes = await otro.locator("#t-posicion").innerText();
    exigir(antes === "2", "A-12 tiene 2 personas antes, salió " + antes);
    await fotoDe(otro, "#mi-turno", "09_cliente_consulta_ticket.png");
    await otro.evaluate(() => localStorage.clear());
    await otro.close();
    return "A-12 con 2 personas antes";
  });

  // ------------------------------------------------- BARBERO
  await escenario("EV-07", "RF-20", "El PIN incorrecto no abre el tablero y el correcto sí", async () => {
    await barbero.goto(url + "/#barbero");
    await barbero.fill("#pin-barbero", "9999");
    await barbero.click("#form-pin-barbero button[type=submit]");
    await barbero.waitForSelector("#err-pin-barbero:not([hidden])");
    exigir(await barbero.locator("#panel-barbero").isHidden(), "el panel no debe abrirse");
    await foto(barbero, "10_barbero_pin.png");
    await barbero.fill("#pin-barbero", "1234");
    await barbero.click("#form-pin-barbero button[type=submit]");
    await barbero.waitForSelector("#panel-barbero:not([hidden])");
    return "PIN 9999 rechazado, PIN 1234 aceptado";
  });

  await escenario("EV-08", "RF-10, RF-14", "El tablero muestra la cola y marca en rojo la demora", async () => {
    await barbero.selectOption("#sel-barbero", "pedro");
    exigir((await barbero.locator("#c-pendiente").innerText()) === "2", "Pedro tiene 2 pendientes");
    exigir((await barbero.locator("#col-proceso .tarjeta.demora").count()) === 1, "debe haber 1 demora");
    await foto(barbero, "11_barbero_tablero_demora.png");
    return "2 pendientes y 1 atención demorada en rojo";
  });

  await escenario("EV-09", "RF-11", "Con un cliente en proceso no se puede empezar otro", async () => {
    exigir(await barbero.locator("#col-pendiente [data-accion=avanzar]").first().isDisabled(), "el botón debe estar bloqueado");
    const r = await api("PATCH", "/api/turnos/11/avanzar");
    exigir(r.status === 409, "el servidor debe responder 409");
    return "botón bloqueado y servidor responde 409";
  });

  const latencias = [];
  await escenario("EV-10", "RF-10, RNF-01", "El cambio del barbero llega solo al celular del cliente", async () => {
    await barbero.selectOption("#sel-barbero", "luis");
    await barbero.waitForSelector(`#col-pendiente [data-numero="14"]`);
    const t0 = Date.now();
    await barbero.click(`#col-pendiente [data-accion=avanzar][data-numero="14"]`);
    await cliente.waitForFunction(() => document.getElementById("t-estado").textContent === "¡Te toca!", null, { polling: 10 });
    latencias.push(Date.now() - t0);
    exigir(latencias[0] < 1000, "tardó " + latencias[0] + " ms");
    await fotoDe(cliente, "#mi-turno", "12_cliente_te_toca.png");
    return "el ticket pasó a «¡Te toca!» en " + latencias[0] + " ms sin recargar";
  });

  await escenario("EV-11", "RF-08", "El cliente llama al personal y el barbero lo ve", async () => {
    await cliente.click("#btn-llamar");
    await barbero.waitForSelector("#llamados-barbero:not([hidden])");
    await foto(barbero, "13_barbero_llamado_cliente.png");
    await barbero.click("[data-atender-llamado]");
    await barbero.waitForSelector("#llamados-barbero", { state: "hidden" });
    return "la solicitud aparece en el tablero y desaparece al atenderla";
  });

  await escenario("EV-12", "RF-10, RF-09", "Se marca listo y se cobra; el pago no se puede repetir", async () => {
    await barbero.click(`#col-proceso [data-accion=avanzar][data-numero="14"]`);
    await barbero.waitForSelector(`#col-listo [data-accion=cobrar][data-numero="14"]`);
    await barbero.click(`#col-listo [data-accion=cobrar][data-numero="14"]`);
    await barbero.waitForSelector("#modal-pago:not([hidden])");
    exigir((await barbero.locator("#m-monto").innerText()) === "S/ 20", "el monto debe ser S/ 20");
    await foto(barbero, "14_pago_metodos.png");
    await barbero.click("[data-metodo=Yape]");
    await barbero.waitForSelector("#modal-pago", { state: "hidden" });
    await cliente.waitForFunction(() => document.getElementById("btn-pagar").textContent === "Pagado con Yape");
    const r = await api("POST", "/api/turnos/14/pagar", { metodoPago: "Plin" });
    exigir(r.status === 409, "el segundo pago debe dar 409");
    return "S/ 20 con Yape; un segundo pago responde 409";
  });

  await escenario("EV-13", "RF-12", "El barbero registra a un cliente que llegó sin turno", async () => {
    await barbero.click("#btn-abrir-presencial");
    await barbero.fill("#p-nombre", "Mateo");
    await barbero.fill("#p-celular", "912345678");
    await barbero.selectOption("#p-servicio", "nino");
    await foto(barbero, "15_barbero_turno_presencial.png");
    await barbero.click("#form-presencial button[type=submit]");
    await barbero.waitForSelector(`#col-pendiente [data-numero="15"]`);
    const texto = await barbero.locator("#col-pendiente .tarjeta").last().innerText();
    exigir(/PRESENCIAL/.test(texto), "debe figurar como presencial");
    return "A-15 entra a la misma cola con origen PRESENCIAL";
  });

  await escenario("EV-14", "RF-13, RF-07", "El barbero marca «No llegó» y el cliente cancela su propio turno", async () => {
    const antes = await api("GET", "/api/turnos/buscar?q=A-15");
    exigir(antes.datos.resultados[0].estado === "pendiente", "A-15 debe estar pendiente");
    await barbero.click(`[data-accion=nollego][data-numero="15"]`);
    await barbero.waitForSelector(`[data-numero="15"]`, { state: "detached" });
    const r = await api("GET", "/api/turnos/buscar?q=A-15");
    exigir(r.datos.resultados[0].estado === "cancelado", "debe quedar cancelado");
    const listo = await api("PATCH", "/api/turnos/14/cancelar", {});
    exigir(listo.status === 400, "un turno listo no se cancela");

    // El propio cliente cancela desde su ticket
    await api("POST", "/api/turnos", { cliente: "Lucía", celular: "966666666", servicio: "barba", barbero: "luis" });
    const otro = await ctxPc.newPage();
    otro.on("dialog", (d) => d.accept());
    await otro.goto(url + "/#cliente");
    await otro.waitForSelector(".servicio");
    await otro.fill("#q-turno", "966666666");
    await otro.click("#form-buscar-turno button");
    await otro.click("#btn-cancelar-turno");
    await otro.waitForFunction(() => document.getElementById("t-estado").textContent === "Cancelado");
    await otro.evaluate(() => localStorage.clear());
    await otro.close();
    return "A-15: «" + r.datos.resultados[0].motivoCancelacion + "»; A-16 cancelado por la clienta; cancelar uno ya listo responde 400";
  });

  // ------------------------------------------------- DUEÑO
  await escenario("EV-15", "RF-15", "Los indicadores del panel coinciden con la base de datos", async () => {
    await dueno.goto(url + "/#dueno");
    await dueno.fill("#pin-dueno", "2026");
    await dueno.click("#form-pin-dueno button[type=submit]");
    await dueno.waitForSelector("#panel-dueno:not([hidden])");
    const kpi = await dueno.locator(".kpi strong").allInnerTexts();
    const { createDatabase } = require(path.join(APP, "src", "db", "database.js"));
    const store = createDatabase(dbPath, { autoSeed: false });
    const precios = Object.fromEntries(store.getServicios().map((s) => [s.id, s.precio]));
    const turnos = store.getTurnos();
    store.close();
    const ventas = turnos.filter((t) => t.pagado && t.estado !== "cancelado").reduce((a, t) => a + precios[t.servicio], 0);
    const listos = turnos.filter((t) => t.estado === "listo").length;
    exigir(kpi[0] === String(listos), `atendidos: panel ${kpi[0]}, base ${listos}`);
    exigir(kpi[1] === "S/ " + ventas, `ventas: panel ${kpi[1]}, base ${ventas}`);
    await foto(dueno, "16_dueno_panel.png");
    await foto(dueno, "17_dueno_panel_completo.png", { fullPage: true });
    return `atendidos ${kpi[0]}, ventas ${kpi[1]}, espera promedio ${kpi[2]}`;
  });

  await escenario("EV-16", "RF-14", "La demora aparece como alerta para el dueño", async () => {
    const texto = await dueno.locator("#alertas").innerText();
    exigir(/Demora · A-10/.test(texto), texto);
    await fotoDe(dueno, ".caja-alerta", "18_dueno_alertas.png");
    return texto.trim();
  });

  await escenario("EV-17", "RF-18", "Pausar a un barbero lo quita de la vista del cliente", async () => {
    await dueno.click("[data-toggle-barbero=luis]");
    await cliente.waitForFunction(() => document.querySelectorAll("#lista-espera li").length === 2);
    const r = await api("POST", "/api/turnos", { cliente: "Prueba", celular: "933333333", servicio: "corte", barbero: "luis" });
    exigir(r.status === 400, "no debe aceptar turnos para un barbero en pausa");
    await fotoDe(dueno, ".bloque-gestion", "19_dueno_gestion.png");
    await dueno.click("[data-toggle-barbero=luis]");
    await cliente.waitForFunction(() => document.querySelectorAll("#lista-espera li").length === 3);
    return "Luis desaparece y vuelve sin recargar; el servidor rechaza turnos para él";
  });

  await escenario("EV-18", "RF-19", "Cambiar una tarifa se refleja en el catálogo del cliente", async () => {
    await dueno.fill("[data-serv-precio=corte]", "18");
    await dueno.click("[data-guardar-servicio=corte]");
    await cliente.waitForFunction(() => document.querySelector("[data-servicio-id=corte] .precio").textContent === "S/ 18");
    await dueno.fill("[data-serv-precio=corte]", "15");
    await dueno.click("[data-guardar-servicio=corte]");
    await cliente.waitForFunction(() => document.querySelector("[data-servicio-id=corte] .precio").textContent === "S/ 15");
    return "Corte clásico pasó de S/ 15 a S/ 18 en la vista del cliente";
  });

  await escenario("EV-19", "RF-16", "El historial filtra por estado y por texto", async () => {
    await dueno.selectOption("#filtro-estado", "cancelado");
    exigir((await dueno.locator("#tbody-historial tr").count()) === 2, "debe haber 2 cancelados");
    await dueno.selectOption("#filtro-estado", "todos");
    await dueno.fill("#filtro-texto", "carlos");
    exigir((await dueno.locator("#tbody-historial tr").count()) === 1, "debe encontrar a Carlos");
    await dueno.fill("#filtro-texto", "");
    await fotoDe(dueno, ".caja-historial", "20_dueno_historial.png");
    return "2 cancelados y 1 coincidencia para «carlos»";
  });

  await escenario("EV-20", "RF-17", "El reporte CSV se descarga con todos los turnos", async () => {
    const [descarga] = await Promise.all([dueno.waitForEvent("download"), dueno.click("#btn-exportar-csv")]);
    const destino = path.join(__dirname, "reporte_csv_generado.csv");
    await descarga.saveAs(destino);
    const lineas = fs.readFileSync(destino, "utf8").split("\r\n");
    exigir(lineas.length === 17, "se esperaban 16 turnos y cabecera, salieron " + lineas.length + " líneas");
    return descarga.suggestedFilename() + " con cabecera y 16 turnos";
  });

  await escenario("EV-21", "RF-21", "El dueño obtiene el enlace para el código QR", async () => {
    await dueno.click("#btn-ver-qr");
    const texto = await dueno.locator("#qr-url").innerText();
    exigir(texto === url + "/#cliente", texto);
    await foto(dueno, "21_dueno_enlace_qr.png");
    await dueno.click("#mqr-cerrar");
    return "el enlace apunta a la vista del cliente";
  });

  // ------------------------------------------------- NO FUNCIONALES
  await escenario("EV-22", "RNF-01", "Los cambios llegan a otra pantalla en menos de 1 segundo", async () => {
    for (let i = 0; i < 20; i += 1) {
      const activo = i % 2 === 1;
      const esperados = activo ? 3 : 2;
      const t0 = Date.now();
      await api("PATCH", "/api/barberos/luis", { activo });
      await cliente.waitForFunction((n) => document.querySelectorAll("#lista-espera li").length === n, esperados, { polling: 10 });
      latencias.push(Date.now() - t0);
    }
    const max = Math.max(...latencias);
    const orden = latencias.slice().sort((a, b) => a - b);
    exigir(max < 1000, "máximo " + max + " ms");
    return `${latencias.length} cambios medidos en la misma máquina: mediana ${orden[Math.floor(orden.length / 2)]} ms, máximo ${max} ms`;
  });

  await escenario("EV-23", "RNF-02", "Las tres vistas se usan desde 360 px sin desplazamiento horizontal", async () => {
    const p = await ctxPc.newPage();
    await p.setViewportSize({ width: 360, height: 740 });
    const anchos = [];
    for (const vista of ["cliente", "barbero", "dueno"]) {
      await p.goto(url + "/#" + vista);
      const pinDemo = p.locator(`[data-demo-pin=${vista}]`);
      if (vista !== "cliente") await pinDemo.click();
      await p.waitForTimeout(400);
      // Borde derecho más lejano de lo visible (la tabla del historial tiene su propio desplazamiento)
      anchos.push(await p.evaluate(() => {
        let borde = 0;
        document.querySelectorAll("body *").forEach((el) => {
          const caja = el.getBoundingClientRect();
          if (caja.width > 0 && !el.closest(".tabla-envoltura")) borde = Math.max(borde, caja.right);
        });
        return Math.round(borde);
      }));
      if (vista === "barbero") await foto(p, "22_barbero_movil.png");
      if (vista === "dueno") await foto(p, "23_dueno_movil.png");
    }
    await p.close();
    exigir(anchos.every((a) => a <= 360), "anchos: " + anchos.join(", "));
    return "borde derecho del contenido (cliente, barbero, dueño): " + anchos.join(", ") + " px";
  });

  await escenario("EV-24", "RNF-04", "El texto que escribe el cliente no se ejecuta como código", async () => {
    await api("POST", "/api/turnos", {
      cliente: "<img src=x onerror=window.x=1>", celular: "922222222", servicio: "corte", barbero: "juan"
    });
    await dueno.waitForFunction(() => document.getElementById("tbody-historial").textContent.includes("<img src=x"));
    exigir((await dueno.evaluate(() => window.x)) === undefined, "el código se ejecutó");
    return "la etiqueta HTML se muestra como texto";
  });

  await escenario("EV-25", "RNF-03", "Los datos siguen ahí después de reiniciar el servidor", async () => {
    const antes = (await api("GET", "/api/estado")).datos.turnos.length;
    await cliente.close();
    await barbero.close();
    await dueno.close();
    await app.stop();
    app = createApp({ PORT: 0, HOST: "127.0.0.1", DB_PATH: dbPath });
    url = (await app.start()).url;
    const despues = (await api("GET", "/api/estado")).datos;
    exigir(despues.turnos.length === antes, antes + " contra " + despues.turnos.length);
    const a14 = despues.turnos.find((t) => t.numero === 14);
    exigir(a14.pagado && a14.metodoPago === "Yape", "A-14 debe seguir pagado");
    return antes + " turnos antes y después; A-14 sigue pagado con Yape";
  });

  await escenario("EV-26", "RNF-05", "El servidor responde rápido con una jornada muy cargada", async () => {
    for (let i = 0; i < 300; i += 1) {
      await api("POST", "/api/turnos", {
        cliente: "Carga " + i, celular: "9" + String(10000000 + i), servicio: "corte", barbero: "luis", origen: "presencial"
      });
    }
    const t = [];
    for (let i = 0; i < 100; i += 1) {
      const t0 = performance.now();
      await api("GET", "/api/estado");
      t.push(performance.now() - t0);
    }
    t.sort((a, b) => a - b);
    exigir(t[94] < 200, "p95 " + t[94].toFixed(1) + " ms");
    return `GET /api/estado con 317 turnos: mediana ${t[50].toFixed(1)} ms, p95 ${t[94].toFixed(1)} ms (local)`;
  });

  await escenario("EV-27", "General", "No hubo errores de JavaScript sin controlar en las pantallas", async () => {
    exigir(errores.length === 0, errores.join(" | "));
    return "0 errores durante todo el recorrido";
  });

  await navegador.close();
  await app.stop();
  fs.rmSync(tmp, { recursive: true, force: true });

  const pasan = resultados.filter((r) => r.ok).length;
  const fecha = new Date().toLocaleString("es-PE", { timeZone: "America/Lima" });
  const lineas = [
    "TurnoYa 2.1.0 · Resultados de la validación de extremo a extremo",
    "Fecha: " + fecha + " (hora de Perú)",
    "Entorno: Node.js " + process.version + ", Chromium " + navegador.version(),
    "Resultado: " + pasan + " de " + resultados.length + " escenarios pasan",
    ""
  ].concat(resultados.map((r) => `[${r.ok ? "PASA" : "FALLA"}] ${r.id} (${r.requisitos}) ${r.titulo}\n        ${r.detalle}`));
  fs.writeFileSync(path.join(__dirname, "resultados_validacion_e2e.txt"), lineas.join("\n") + "\n");
  fs.writeFileSync(path.join(__dirname, "resultados_validacion_e2e.json"), JSON.stringify({ fecha, resultados }, null, 2));
  console.log(`\n${pasan} de ${resultados.length} escenarios pasan`);
  process.exit(pasan === resultados.length ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
