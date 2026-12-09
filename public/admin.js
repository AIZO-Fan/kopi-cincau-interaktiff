(() => {
  const loginSection = document.getElementById("loginSection");
  const dashboardSection = document.getElementById("dashboardSection");
  const pinForm = document.getElementById("pinForm");
  const pinInput = document.getElementById("pinInput");
  const pinError = document.getElementById("pinError");
  const logoutBtn = document.getElementById("logoutBtn");

  const statTotalRevenue = document.getElementById("statTotalRevenue");
  const statCompletedRevenue = document.getElementById("statCompletedRevenue");
  const statActiveOrders = document.getElementById("statActiveOrders");
  const statTotalOrders = document.getElementById("statTotalOrders");

  const filterTabs = document.querySelectorAll(".filter-tab");
  const refreshBtn = document.getElementById("refreshBtn");
  const ordersList = document.getElementById("ordersList");

  let adminPin = sessionStorage.getItem("kopi_cincau_admin_pin") || "";
  let currentFilter = "all";
  let cachedOrders = [];
  let pollTimer = null;

  const formatRp = (n) => "Rp " + Number(n || 0).toLocaleString("id-ID");

  function normalizeWaTo62(wa) {
    const digits = String(wa || "").replace(/\D/g, "");
    if (digits.startsWith("0")) return "62" + digits.slice(1);
    if (digits.startsWith("8")) return "62" + digits;
    return digits;
  }

  function formatTime(iso) {
    try {
      return new Date(iso).toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return iso;
    }
  }

  async function fetchOrders() {
    if (!adminPin) return;
    const res = await fetch("/api/orders", {
      headers: { "x-admin-pin": adminPin },
    });

    if (res.status === 401) {
      sessionStorage.removeItem("kopi_cincau_admin_pin");
      adminPin = "";
      showLogin("PIN Admin salah. Silakan coba lagi.");
      return;
    }

    const data = await res.json();
    cachedOrders = data.orders || [];
    renderSummary(data.summary || {});
    renderOrders();
  }

  function renderSummary(summary) {
    statTotalRevenue.textContent = formatRp(summary.totalRevenue);
    statCompletedRevenue.textContent = formatRp(summary.completedRevenue);
    statActiveOrders.textContent = String(summary.activeOrders || 0);
    statTotalOrders.textContent = String(summary.totalOrders || 0);
  }

  function renderOrders() {
    const filtered =
      currentFilter === "all"
        ? cachedOrders
        : cachedOrders.filter((o) => o.status === currentFilter);

    if (filtered.length === 0) {
      ordersList.innerHTML = `<div class="cart-empty" style="background: var(--card-bg); border: 1.5px solid var(--border); border-radius: 16px;">Belum ada pesanan pada kategori ini.</div>`;
      return;
    }

    ordersList.innerHTML = "";
    filtered.forEach((order) => {
      const card = document.createElement("article");
      card.className = "order-card";

      const itemsHtml = (order.items || [])
        .map(
          (item, i) => `
          <div>
            <strong>${i + 1}. Kopi Cincau (${item.sizeLabel})</strong> — ${formatRp(item.price)}
            <span style="color: var(--text-muted);">
              • Cincau: ${item.cincauLabel} • Es: ${item.iceLabel} • Kopi: ${item.coffeePct}%
            </span>
          </div>`
        )
        .join("");

      const noteHtml = order.customerNote
        ? `<div style="font-size: 0.82rem; color: #7b4a26;">📝 Catatan: <strong>${escapeHtml(order.customerNote)}</strong></div>`
        : "";

      const wa62 = normalizeWaTo62(order.customerWa);
      const waMsg = encodeURIComponent(
        `Halo ${order.customerName}, pesanan Kopi Cincau (${order.id}) total ${formatRp(order.totalPrice)} sedang kami proses ya!`
      );

      card.innerHTML = `
        <div class="order-top">
          <div>
            <div class="order-id">${escapeHtml(order.id)} • ${escapeHtml(order.customerName)}</div>
            <div class="order-meta">🕒 ${formatTime(order.createdAt)} • 📱 WA: ${escapeHtml(order.customerWa)}</div>
          </div>
          <span class="status-badge status-${escapeHtml(order.status)}">${escapeHtml(order.status)}</span>
        </div>
        <div class="order-items">${itemsHtml}</div>
        ${noteHtml}
        <div class="order-bottom">
          <div>
            <span style="font-size: 0.78rem; color: var(--text-muted);">Total:</span>
            <strong style="font-size: 1.05rem; color: var(--espresso);">${formatRp(order.totalPrice)}</strong>
          </div>
          <div class="order-actions">
            <a class="wa-link" href="https://wa.me/${wa62}?text=${waMsg}" target="_blank" rel="noopener">💬 Hubungi WA Pelanggan</a>
            <select class="status-select" data-id="${escapeHtml(order.id)}">
              <option value="baru" ${order.status === "baru" ? "selected" : ""}>Baru</option>
              <option value="diproses" ${order.status === "diproses" ? "selected" : ""}>Diproses</option>
              <option value="selesai" ${order.status === "selesai" ? "selected" : ""}>Selesai</option>
              <option value="dibatalkan" ${order.status === "dibatalkan" ? "selected" : ""}>Dibatalkan</option>
            </select>
            <button type="button" class="del-btn" data-id="${escapeHtml(order.id)}">Hapus</button>
          </div>
        </div>
      `;

      ordersList.appendChild(card);
    });

    ordersList.querySelectorAll(".status-select").forEach((sel) => {
      sel.addEventListener("change", async () => {
        const id = sel.dataset.id;
        await fetch(`/api/orders/${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "x-admin-pin": adminPin,
          },
          body: JSON.stringify({ status: sel.value }),
        });
        fetchOrders();
      });
    });

    ordersList.querySelectorAll(".del-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.id;
        await fetch(`/api/orders/${encodeURIComponent(id)}`, {
          method: "DELETE",
          headers: { "x-admin-pin": adminPin },
        });
        fetchOrders();
      });
    });
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showLogin(errMsg) {
    clearInterval(pollTimer);
    loginSection.hidden = false;
    dashboardSection.hidden = true;
    logoutBtn.hidden = true;
    if (errMsg) {
      pinError.textContent = errMsg;
      pinError.hidden = false;
    } else {
      pinError.hidden = true;
    }
  }

  function showDashboard() {
    loginSection.hidden = true;
    dashboardSection.hidden = false;
    logoutBtn.hidden = false;
    pinError.hidden = true;
    fetchOrders();
    clearInterval(pollTimer);
    pollTimer = setInterval(fetchOrders, 10000);
  }

  pinForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const entered = pinInput.value.trim();
    if (!entered) return;

    const res = await fetch("/api/orders", {
      headers: { "x-admin-pin": entered },
    });
    if (res.ok) {
      adminPin = entered;
      sessionStorage.setItem("kopi_cincau_admin_pin", adminPin);
      pinInput.value = "";
      showDashboard();
    } else {
      showLogin("PIN Admin salah. Silakan coba lagi.");
    }
  });

  logoutBtn.addEventListener("click", () => {
    sessionStorage.removeItem("kopi_cincau_admin_pin");
    adminPin = "";
    showLogin("");
  });

  filterTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      filterTabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      currentFilter = tab.dataset.filter;
      renderOrders();
    });
  });

  refreshBtn.addEventListener("click", fetchOrders);

  if (adminPin) {
    showDashboard();
  }
})();
