const crypto = require("node:crypto");
const {
  readOrders,
  writeOrders,
  isAdminAuthorized,
  buildSummary,
  sendJson,
  readJsonBody,
} = require("../lib/storage");

module.exports = async function handler(req, res) {
  if (req.method === "GET") {
    if (!isAdminAuthorized(req)) {
      return sendJson(res, 401, { error: "PIN Admin salah atau belum diisi." });
    }
    try {
      const orders = (await readOrders()).sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );
      return sendJson(res, 200, { orders, summary: buildSummary(orders) });
    } catch (err) {
      return sendJson(res, 500, { error: err.message || "Gagal membaca pesanan." });
    }
  }

  if (req.method === "POST") {
    try {
      const body = await readJsonBody(req);
      const customerName = String(body.customerName || "").trim();
      const customerWa = String(body.customerWa || "").replace(/\D/g, "");
      const customerNote = String(body.customerNote || "").trim();
      const items = Array.isArray(body.items) ? body.items : [];

      if (!customerName) {
        return sendJson(res, 400, { error: "Nama pembeli wajib diisi." });
      }
      if (customerWa.length < 9) {
        return sendJson(res, 400, { error: "Nomor WhatsApp pelanggan tidak valid." });
      }
      if (items.length === 0) {
        return sendJson(res, 400, { error: "Keranjang pesanan masih kosong." });
      }

      const totalPrice = items.reduce((sum, item) => sum + (Number(item.price) || 0), 0);
      const order = {
        id: "KC-" + crypto.randomBytes(3).toString("hex").toUpperCase(),
        customerName,
        customerWa,
        customerNote,
        items,
        totalPrice,
        status: "baru",
        createdAt: new Date().toISOString(),
      };

      const orders = await readOrders();
      orders.push(order);
      await writeOrders(orders);

      return sendJson(res, 201, { order });
    } catch (err) {
      return sendJson(res, 400, { error: err.message || "Gagal memproses pesanan." });
    }
  }

  res.setHeader("Allow", "GET, POST");
  return sendJson(res, 405, { error: "Method tidak diizinkan." });
};
