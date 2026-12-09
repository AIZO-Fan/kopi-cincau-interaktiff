const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const ordersHandler = require("../api/orders");
const orderByIdHandler = require("../api/orders/[id]");

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = path.resolve(__dirname, "..", "public");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
};

function serveStatic(reqPath, res) {
  const cleanPath = reqPath === "/" ? "/index.html" : reqPath === "/admin" ? "/admin.html" : reqPath;
  const resolved = path.resolve(ROOT_DIR, "." + cleanPath);

  if (!resolved.startsWith(ROOT_DIR)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.readFile(resolved, (err, content) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not Found");
      return;
    }
    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = url.pathname;

  if (pathname === "/api/orders") {
    return ordersHandler(req, res);
  }

  if (pathname.startsWith("/api/orders/")) {
    const id = pathname.replace("/api/orders/", "");
    req.query = { id };
    return orderByIdHandler(req, res);
  }

  serveStatic(pathname, res);
});

server.listen(PORT, () => {
  console.log(`Kopi Cincau Craft berjalan di http://localhost:${PORT}`);
  console.log(`Halaman Admin: http://localhost:${PORT}/admin.html`);
});
