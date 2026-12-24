const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { URL } = require("node:url");

const defaultConfig = require("./src/config");
const { createDatabase } = require("./src/db/database");
const { createApiRouter } = require("./src/routes/api");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

function createBroadcaster() {
  const clients = new Set();

  function addClient(res) {
    clients.add(res);
    res.on("close", () => {
      clients.delete(res);
    });
  }

  function emit(eventName, data) {
    const payload = `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const res of clients) {
      try {
        res.write(payload);
      } catch {
        clients.delete(res);
      }
    }
  }

  function closeAll() {
    for (const res of clients) {
      try {
        res.end();
      } catch {
        // ignorar
      }
    }
    clients.clear();
  }

  return { addClient, emit, closeAll };
}

function serveStaticFile(filePath, res) {
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Archivo no encontrado");
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
      "X-Content-Type-Options": "nosniff"
    });
    res.end(content);
  });
}

/**
 * Crea la instancia del servidor TurnoYa (útil tanto para ejecución normal como para pruebas).
 */
function createApp(customConfig) {
  const config = { ...defaultConfig, ...(customConfig || {}) };
  const store = createDatabase(config.DB_PATH, { autoSeed: true });
  const broadcast = createBroadcaster();
  const handleApi = createApiRouter({ store, config, broadcast });

  const server = http.createServer(async (req, res) => {
    let url;
    try {
      url = new URL(req.url, "http://localhost");
    } catch {
      // Una URL malformada (ej. "//") no debe tumbar el servidor
      res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Solicitud no válida");
      return;
    }

    if (url.pathname.startsWith("/api/")) {
      await handleApi(req, res, url);
      return;
    }

    // Sirve la lógica de dominio única directamente al navegador
    if (url.pathname === "/js/logica.js") {
      serveStaticFile(config.DOMAIN_FILE, res);
      return;
    }

    const reqPath = url.pathname === "/" ? "/index.html" : url.pathname;
    const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, "");
    const fullPath = path.join(config.PUBLIC_DIR, safePath);

    if (!fullPath.startsWith(path.resolve(config.PUBLIC_DIR))) {
      res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Acceso denegado");
      return;
    }

    serveStaticFile(fullPath, res);
  });

  // Heartbeat para mantener vivas conexiones SSE
  const heartbeat = setInterval(() => {
    broadcast.emit("latido", { t: Date.now() });
  }, 25000);
  heartbeat.unref();

  async function start() {
    await new Promise((resolve) => {
      server.listen(config.PORT, config.HOST, resolve);
    });
    const addr = server.address();
    return {
      host: addr.address,
      port: addr.port,
      url: `http://${addr.address}:${addr.port}`
    };
  }

  async function stop() {
    clearInterval(heartbeat);
    broadcast.closeAll();
    await new Promise((resolve) => server.close(resolve));
    store.close();
  }

  return { server, store, config, start, stop };
}

if (require.main === module) {
  const app = createApp();
  app
    .start()
    .then(({ url }) => {
      console.log(`TurnoYa activo en ${url}`);
    })
    .catch((err) => {
      console.error("Error al iniciar TurnoYa:", err);
      process.exit(1);
    });
}

module.exports = { createApp };
