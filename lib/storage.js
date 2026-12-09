const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const ADMIN_PIN = process.env.ADMIN_PIN || "1234";
const KV_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
const KV_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";
const KV_KEY = "kopi_cincau_orders";

const IS_VERCEL = Boolean(process.env.VERCEL);
const DATA_DIR = IS_VERCEL
  ? path.join(os.tmpdir(), "kopi-cincau-data")
  : path.join(process.cwd(), "data");
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");

const VALID_STATUSES = new Set(["baru", "diproses", "selesai", "dibatalkan"]);

function hasKvConfig() {
  return Boolean(KV_URL && KV_TOKEN);
}

async function kvRequest(commandArgs) {
  const res = await fetch(KV_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${KV_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(commandArgs),
  });
  if (!res.ok) {
    throw new Error(`Database error (${res.status})`);
  }
  const data = await res.json();
  return data.result;
}

function ensureLocalFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(ORDERS_FILE)) {
    fs.writeFileSync(ORDERS_FILE, "[]", "utf8");
  }
}

async function readOrders() {
  if (hasKvConfig()) {
    const raw = await kvRequest(["GET", KV_KEY]);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  ensureLocalFile();
  try {
    const raw = fs.readFileSync(ORDERS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeOrders(orders) {
  const serialized = JSON.stringify(orders);
  if (hasKvConfig()) {
    await kvRequest(["SET", KV_KEY, serialized]);
    return;
  }

  ensureLocalFile();
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2), "utf8");
}

function isAdminAuthorized(req) {
  const pin = req.headers["x-admin-pin"];
  return typeof pin === "string" && pin === ADMIN_PIN;
}

function buildSummary(orders) {
  let totalRevenue = 0;
  let completedRevenue = 0;
  let activeOrders = 0;

  for (const order of orders) {
    if (order.status !== "dibatalkan") {
      totalRevenue += Number(order.totalPrice) || 0;
    }
    if (order.status === "selesai") {
      completedRevenue += Number(order.totalPrice) || 0;
    }
    if (order.status === "baru" || order.status === "diproses") {
      activeOrders += 1;
    }
  }

  return {
    totalOrders: orders.length,
    activeOrders,
    totalRevenue,
    completedRevenue,
  };
}

function sendJson(res, statusCode, data) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  if (req.body && typeof req.body === "object") {
    return Promise.resolve(req.body);
  }
  if (typeof req.body === "string") {
    try {
      return Promise.resolve(req.body ? JSON.parse(req.body) : {});
    } catch {
      return Promise.reject(new Error("Invalid JSON"));
    }
  }
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1024 * 256) {
        reject(new Error("Payload too large"));
      }
    });
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
    req.on("error", reject);
  });
}

module.exports = {
  ADMIN_PIN,
  VALID_STATUSES,
  hasKvConfig,
  readOrders,
  writeOrders,
  isAdminAuthorized,
  buildSummary,
  sendJson,
  readJsonBody,
};
