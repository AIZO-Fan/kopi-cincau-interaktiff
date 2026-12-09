const {
  VALID_STATUSES,
  readOrders,
  writeOrders,
  isAdminAuthorized,
  buildSummary,
  sendJson,
  readJsonBody,
} = require("../../lib/storage");

module.exports = async function handler(req, res) {
  if (!isAdminAuthorized(req)) {
    return sendJson(res, 401, { error: "PIN Admin salah." });
  }

  const orderId = (req.query && req.query.id) || req.url.split("/").pop().split("?")[0];

  if (req.method === "PATCH") {
    try {
      const body = await readJsonBody(req);
      if (!VALID_STATUSES.has(body.status)) {
        return sendJson(res, 400, { error: "Status pesanan tidak valid." });
      }
      const orders = await readOrders();
      const idx = orders.findIndex((o) => o.id === orderId);
      if (idx === -1) {
        return sendJson(res, 404, { error: "Pesanan tidak ditemukan." });
      }
      orders[idx].status = body.status;
      await writeOrders(orders);
      return sendJson(res, 200, { order: orders[idx], summary: buildSummary(orders) });
    } catch (err) {
      return sendJson(res, 400, { error: err.message || "Gagal memperbarui pesanan." });
    }
  }

  if (req.method === "DELETE") {
    try {
      const orders = await readOrders();
      const filtered = orders.filter((o) => o.id !== orderId);
      if (filtered.length === orders.length) {
        return sendJson(res, 404, { error: "Pesanan tidak ditemukan." });
      }
      await writeOrders(filtered);
      return sendJson(res, 200, { ok: true, summary: buildSummary(filtered) });
    } catch (err) {
      return sendJson(res, 500, { error: err.message || "Gagal menghapus pesanan." });
    }
  }

  res.setHeader("Allow", "PATCH, DELETE");
  return sendJson(res, 405, { error: "Method tidak diizinkan." });
};
