(() => {
  const SIZES = {
    small: { label: "Small", ml: "250ml", price: 8000 },
    medium: { label: "Medium", ml: "350ml", price: 10000 },
    large: { label: "Large", ml: "500ml", price: 13000 },
  };

  const CINCAU_LEVELS = {
    none: { label: "Belum", count: 0, extra: 0 },
    low: { label: "Low", count: 4, extra: 0 },
    medium: { label: "Medium", count: 8, extra: 1000 },
    high: { label: "High", count: 13, extra: 2000 },
  };

  const ICE_MODES = {
    none: { label: "Belum", count: 0 },
    in_cup: { label: "Di Gelas", count: 6 },
    separate: { label: "Dipisah", count: 6 },
  };

  const state = {
    size: "medium",
    cincau: "none",
    iceMode: "none",
    iceCount: 0,
    coffeeLevel: 0,
    soundOn: true,
    cart: [],
  };

  // DOM Elements
  const cupWrapper = document.getElementById("cupWrapper");
  const cupZone = document.getElementById("cupZone");
  const cupSizeTag = document.getElementById("cupSizeTag");
  const cincauLayer = document.getElementById("cincauLayer");
  const iceLayer = document.getElementById("iceLayer");
  const separateIcePack = document.getElementById("separateIcePack");
  const separateIceCubes = document.getElementById("separateIceCubes");
  const coffeeLiquid = document.getElementById("coffeeLiquid");
  const coffeeStream = document.getElementById("coffeeStream");
  const cupCondensation = document.getElementById("cupCondensation");
  const pourMeterFill = document.getElementById("pourMeterFill");
  const dropHint = document.getElementById("dropHint");
  const floatingToast = document.getElementById("floatingToast");

  const chipSize = document.getElementById("chipSize");
  const chipCincau = document.getElementById("chipCincau");
  const chipIce = document.getElementById("chipIce");
  const chipCoffee = document.getElementById("chipCoffee");
  const livePrice = document.getElementById("livePrice");

  const sizeBtns = document.querySelectorAll(".size-btn");
  const levelBtns = document.querySelectorAll(".level-btn");
  const iceBtns = document.querySelectorAll(".ice-btn");
  const scoopCincauBtn = document.getElementById("scoopCincauBtn");
  const dropIceBtn = document.getElementById("dropIceBtn");
  const pourCoffeeBtn = document.getElementById("pourCoffeeBtn");
  const pourBtnText = document.getElementById("pourBtnText");
  const quickFillBtn = document.getElementById("quickFillBtn");
  const addToCartBtn = document.getElementById("addToCartBtn");
  const ctaText = document.getElementById("ctaText");
  const resetCupBtn = document.getElementById("resetCupBtn");
  const stepPills = document.querySelectorAll(".step-pill");

  const soundToggle = document.getElementById("soundToggle");
  const soundIcon = document.getElementById("soundIcon");
  const cartOpenBtn = document.getElementById("cartOpenBtn");
  const cartCount = document.getElementById("cartCount");
  const cartModal = document.getElementById("cartModal");
  const closeCartBtn = document.getElementById("closeCartBtn");
  const cartItemsList = document.getElementById("cartItemsList");
  const cartTotalPrice = document.getElementById("cartTotalPrice");
  const makeAnotherBtn = document.getElementById("makeAnotherBtn");
  const sendWaBtn = document.getElementById("sendWaBtn");
  const customerNameInput = document.getElementById("customerName");
  const customerWaInput = document.getElementById("customerWa");
  const customerNoteInput = document.getElementById("customerNote");
  const checkoutError = document.getElementById("checkoutError");

  const receiptModal = document.getElementById("receiptModal");
  const receiptText = document.getElementById("receiptText");
  const copyReceiptBtn = document.getElementById("copyReceiptBtn");
  const closeReceiptBtn = document.getElementById("closeReceiptBtn");

  // Audio Synthesizer (Web Audio API)
  let audioCtx = null;
  function getAudioCtx() {
    if (!state.soundOn) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function playPlop() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(220, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(90, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.13);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.14);
  }

  function playClink() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [1320, 1760].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + i * 0.04);
      gain.gain.setValueAtTime(0.1, now + i * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.16);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.04);
      osc.stop(now + i * 0.04 + 0.17);
    });
  }

  function playDing() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.31);
  }

  // Helpers
  const formatRp = (num) => "Rp " + num.toLocaleString("id-ID");

  let toastTimer = null;
  function showToast(msg) {
    floatingToast.textContent = msg;
    floatingToast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      floatingToast.classList.remove("show");
    }, 1700);
  }

  function calculateCurrentPrice() {
    const base = SIZES[state.size].price;
    const cincauExtra = CINCAU_LEVELS[state.cincau].extra;
    return base + cincauExtra;
  }

  // Render Functions
  function renderCupSize() {
    cupWrapper.classList.remove("size-small", "size-medium", "size-large");
    cupWrapper.classList.add(`size-${state.size}`);
    const s = SIZES[state.size];
    cupSizeTag.textContent = `${s.label.toUpperCase()} • ${s.ml}`;

    sizeBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.size === state.size);
    });
  }

  function renderCincau() {
    const targetCount = CINCAU_LEVELS[state.cincau].count;
    cincauLayer.innerHTML = "";
    for (let i = 0; i < targetCount; i++) {
      const cube = document.createElement("div");
      cube.className = "cincau-cube";
      cube.style.transform = `rotate(${((i * 19) % 24) - 12}deg)`;
      cincauLayer.appendChild(cube);
    }

    levelBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.cincau === state.cincau);
    });
  }

  function renderIce() {
    iceLayer.innerHTML = "";
    separateIceCubes.innerHTML = "";

    iceBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.ice === state.iceMode);
    });

    if (state.iceMode === "in_cup") {
      separateIcePack.classList.remove("visible");
      for (let i = 0; i < state.iceCount; i++) {
        const cube = document.createElement("div");
        cube.className = "ice-cube";
        cube.style.setProperty("--rot", `${((i * 23) % 30) - 15}deg`);
        iceLayer.appendChild(cube);
      }
      cupCondensation.classList.toggle("chilled", state.iceCount > 0 && state.coffeeLevel > 20);
    } else if (state.iceMode === "separate") {
      separateIcePack.classList.add("visible");
      for (let i = 0; i < state.iceCount; i++) {
        const cube = document.createElement("div");
        cube.className = "ice-cube";
        cube.style.setProperty("--rot", `${((i * 17) % 26) - 13}deg`);
        separateIceCubes.appendChild(cube);
      }
      cupCondensation.classList.remove("chilled");
    } else {
      separateIcePack.classList.remove("visible");
      cupCondensation.classList.remove("chilled");
    }
  }

  function renderCoffee() {
    coffeeLiquid.style.height = `${state.coffeeLevel}%`;
    pourMeterFill.style.width = `${state.coffeeLevel}%`;

    // Ice floats gently with liquid level
    if (state.iceMode === "in_cup") {
      const topOffset = Math.max(12, 82 - state.coffeeLevel * 0.7);
      iceLayer.style.top = `${topOffset}%`;
      cupCondensation.classList.toggle("chilled", state.iceCount > 0 && state.coffeeLevel > 20);
    }

    if (state.coffeeLevel >= 100) {
      pourBtnText.textContent = "Kopi Sudah Penuh ☕";
    } else if (state.coffeeLevel > 0) {
      pourBtnText.textContent = `Tahan untuk Tuang (${Math.round(state.coffeeLevel)}%)`;
    } else {
      pourBtnText.textContent = "Tahan untuk Tuang Kopi";
    }
  }

  function renderSummaryAndSteps() {
    const s = SIZES[state.size];
    const c = CINCAU_LEVELS[state.cincau];
    const iceLabel = ICE_MODES[state.iceMode].label;

    chipSize.textContent = `🥤 Gelas: ${s.label}`;
    chipCincau.textContent = `⬛ Cincau: ${c.label}`;
    chipIce.textContent = `🧊 Es: ${iceLabel}`;
    chipCoffee.textContent = `☕ Kopi: ${Math.round(state.coffeeLevel)}%`;
    livePrice.textContent = formatRp(calculateCurrentPrice());

    // Step pills
    const step1Done = true;
    const step2Done = state.cincau !== "none";
    const step3Done = state.iceMode !== "none";
    const step4Done = state.coffeeLevel >= 60;

    stepPills.forEach((pill) => {
      const stepNum = Number(pill.dataset.step);
      pill.classList.remove("active", "done");
      if (stepNum === 1 && step1Done) pill.classList.add("done");
      if (stepNum === 2) pill.classList.add(step2Done ? "done" : "active");
      if (stepNum === 3) {
        if (step3Done) pill.classList.add("done");
        else if (step2Done) pill.classList.add("active");
      }
      if (stepNum === 4) {
        if (step4Done) pill.classList.add("done");
        else if (step3Done) pill.classList.add("active");
      }
    });

    // Hint & CTA
    if (state.coffeeLevel < 60) {
      addToCartBtn.disabled = true;
      ctaText.textContent = "Tuang Kopi Min. 60% untuk Memesan";
      if (state.cincau === "none") {
        dropHint.textContent = "Langkah 2: Pilih takaran cincau atau seret sendok ke gelas!";
      } else if (state.iceMode === "none") {
        dropHint.textContent = "Langkah 3: Taruh es batu di gelas atau pilih Es Dipisah!";
      } else {
        dropHint.textContent = "Langkah 4: Tahan tombol Tuang Kopi sampai penuh!";
      }
    } else {
      addToCartBtn.disabled = false;
      ctaText.textContent = `Tambahkan ke Keranjang • ${formatRp(calculateCurrentPrice())}`;
      dropHint.textContent = "Mantap! Racikan kopi cincau siap dipesan 🎉";
    }
  }

  function renderAll() {
    renderCupSize();
    renderCincau();
    renderIce();
    renderCoffee();
    renderSummaryAndSteps();
  }

  // Interactions
  sizeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.size = btn.dataset.size;
      playPlop();
      showToast(`Ukuran gelas: ${SIZES[state.size].label}`);
      renderAll();
    });
  });

  levelBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.cincau = btn.dataset.cincau;
      playPlop();
      showToast(`Cincau level ${CINCAU_LEVELS[state.cincau].label} ditambahkan!`);
      renderAll();
    });
  });

  function cycleCincauScoop() {
    const order = ["none", "low", "medium", "high"];
    const nextIdx = (order.indexOf(state.cincau) + 1) % order.length;
    state.cincau = nextIdx === 0 ? "low" : order[nextIdx];
    playPlop();
    showToast(`🥄 Plop! Cincau ${CINCAU_LEVELS[state.cincau].label}`);
    renderAll();
  }

  scoopCincauBtn.addEventListener("click", cycleCincauScoop);

  iceBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.iceMode = btn.dataset.ice;
      state.iceCount = ICE_MODES[state.iceMode].count;
      playClink();
      showToast(
        state.iceMode === "separate"
          ? "🥡 Es batu dipisah di kantong khusus!"
          : "🧊 Es batu dimasukkan ke gelas!"
      );
      renderAll();
    });
  });

  function addIceAction() {
    if (state.iceMode === "none") {
      state.iceMode = "in_cup";
      state.iceCount = 4;
    } else {
      state.iceCount = Math.min(8, state.iceCount + 2);
    }
    playClink();
    showToast(
      state.iceMode === "separate"
        ? `🧊 +2 Es masuk ke kantong pisah (${state.iceCount})`
        : `🧊 Clink! Es di gelas (${state.iceCount})`
    );
    renderAll();
  }

  dropIceBtn.addEventListener("click", addIceAction);

  // Drag & Drop onto Cup
  scoopCincauBtn.addEventListener("dragstart", (e) => {
    e.dataTransfer.setData("text/plain", "cincau");
  });

  dropIceBtn.addEventListener("dragstart", (e) => {
    e.dataTransfer.setData("text/plain", "ice");
  });

  cupZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    cupZone.classList.add("drag-over");
  });

  cupZone.addEventListener("dragleave", () => {
    cupZone.classList.remove("drag-over");
  });

  cupZone.addEventListener("drop", (e) => {
    e.preventDefault();
    cupZone.classList.remove("drag-over");
    const item = e.dataTransfer.getData("text/plain");
    if (item === "cincau") cycleCincauScoop();
    else if (item === "ice") addIceAction();
  });

  // Pouring Coffee (Hold or Quick Fill)
  let pourInterval = null;
  function startPouring() {
    if (state.coffeeLevel >= 100 || pourInterval) return;
    pourCoffeeBtn.classList.add("pouring");
    coffeeStream.classList.add("pouring");
    getAudioCtx();

    pourInterval = setInterval(() => {
      state.coffeeLevel = Math.min(100, state.coffeeLevel + 3.5);
      renderCoffee();
      renderSummaryAndSteps();
      if (state.coffeeLevel >= 100) {
        stopPouring();
        playDing();
        showToast("☕ Gelas penuh! Siap disajikan.");
      }
    }, 55);
  }

  function stopPouring() {
    clearInterval(pourInterval);
    pourInterval = null;
    pourCoffeeBtn.classList.remove("pouring");
    coffeeStream.classList.remove("pouring");
  }

  pourCoffeeBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    startPouring();
  });
  window.addEventListener("pointerup", stopPouring);
  window.addEventListener("pointercancel", stopPouring);

  quickFillBtn.addEventListener("click", () => {
    coffeeStream.classList.add("pouring");
    state.coffeeLevel = 100;
    playDing();
    renderAll();
    showToast("⚡ Kopi penuh seketika!");
    setTimeout(() => coffeeStream.classList.remove("pouring"), 320);
  });

  // Reset Cup
  function resetCurrentCup() {
    state.size = "medium";
    state.cincau = "none";
    state.iceMode = "none";
    state.iceCount = 0;
    state.coffeeLevel = 0;
    renderAll();
  }

  resetCupBtn.addEventListener("click", () => {
    resetCurrentCup();
    showToast("↺ Gelas dikosongkan");
  });

  // Sound Toggle
  soundToggle.addEventListener("click", () => {
    state.soundOn = !state.soundOn;
    soundIcon.textContent = state.soundOn ? "🔊" : "🔇";
    soundToggle.setAttribute("aria-label", state.soundOn ? "Suara efek aktif" : "Suara efek mati");
  });

  // Cart Logic
  function updateCartBadge() {
    cartCount.textContent = String(state.cart.length);
  }

  function renderCartModal() {
    if (state.cart.length === 0) {
      cartItemsList.innerHTML = `<div class="cart-empty">Keranjang masih kosong. Yuk racik kopi cincau pertamamu! ☕</div>`;
      cartTotalPrice.textContent = "Rp 0";
      sendWaBtn.disabled = true;
      return;
    }

    sendWaBtn.disabled = false;
    let total = 0;
    cartItemsList.innerHTML = "";

    state.cart.forEach((item, idx) => {
      total += item.price;
      const el = document.createElement("div");
      el.className = "cart-item";
      el.innerHTML = `
        <div>
          <h4>#${idx + 1} Kopi Cincau (${item.sizeLabel})</h4>
          <p>Cincau: ${item.cincauLabel} • Es: ${item.iceLabel} • Kopi: ${item.coffeePct}%</p>
        </div>
        <div class="cart-item-right">
          <strong>${formatRp(item.price)}</strong>
          <button type="button" class="remove-item-btn" data-idx="${idx}">Hapus</button>
        </div>
      `;
      cartItemsList.appendChild(el);
    });

    cartTotalPrice.textContent = formatRp(total);

    cartItemsList.querySelectorAll(".remove-item-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.idx);
        state.cart.splice(i, 1);
        updateCartBadge();
        renderCartModal();
      });
    });
  }

  addToCartBtn.addEventListener("click", () => {
    const item = {
      sizeLabel: SIZES[state.size].label,
      cincauLabel: state.cincau === "none" ? "Tanpa Cincau" : CINCAU_LEVELS[state.cincau].label,
      iceLabel: state.iceMode === "none" ? "Tanpa Es" : ICE_MODES[state.iceMode].label,
      coffeePct: Math.round(state.coffeeLevel),
      price: calculateCurrentPrice(),
    };
    state.cart.push(item);
    updateCartBadge();
    playDing();
    renderCartModal();
    cartModal.hidden = false;
    resetCurrentCup();
  });

  cartOpenBtn.addEventListener("click", () => {
    renderCartModal();
    cartModal.hidden = false;
  });

  closeCartBtn.addEventListener("click", () => {
    cartModal.hidden = true;
  });

  makeAnotherBtn.addEventListener("click", () => {
    cartModal.hidden = true;
  });

  function showCheckoutError(msg) {
    if (!msg) {
      checkoutError.hidden = true;
      checkoutError.textContent = "";
      return;
    }
    checkoutError.textContent = msg;
    checkoutError.hidden = false;
  }

  function buildOrderMessage(orderId) {
    const name = customerNameInput.value.trim();
    const wa = customerWaInput.value.trim();
    const note = customerNoteInput.value.trim();
    let total = 0;

    const lines = [
      orderId ? `Kode Pesanan: ${orderId}` : "Pesanan Kopi Cincau",
      `Nama: ${name}`,
      `WA Pelanggan: ${wa}`,
      "",
    ];

    state.cart.forEach((item, idx) => {
      total += item.price;
      lines.push(
        `${idx + 1}. Kopi Cincau (${item.sizeLabel}) — ${formatRp(item.price)}\n   • Cincau: ${item.cincauLabel}\n   • Es Batu: ${item.iceLabel}\n   • Kopi: ${item.coffeePct}%`
      );
    });

    lines.push("");
    lines.push(`Total: ${formatRp(total)}`);
    if (note) lines.push(`Catatan: ${note}`);

    return lines.join("\n");
  }

  sendWaBtn.addEventListener("click", async () => {
    if (state.cart.length === 0) return;

    const customerName = customerNameInput.value.trim();
    const customerWa = customerWaInput.value.replace(/\D/g, "");
    const customerNote = customerNoteInput.value.trim();

    if (!customerName) {
      showCheckoutError("Mohon isi nama pelanggan terlebih dahulu.");
      customerNameInput.focus();
      return;
    }
    if (customerWa.length < 9) {
      showCheckoutError("Mohon isi nomor WhatsApp pelanggan yang valid (min. 9 digit).");
      customerWaInput.focus();
      return;
    }

    showCheckoutError("");
    sendWaBtn.disabled = true;
    sendWaBtn.textContent = "Mengirim...";

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerWa,
          customerNote,
          items: state.cart,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal mengirim pesanan.");
      }

      const msg = buildOrderMessage(data.order.id);
      receiptText.textContent = msg;
      cartModal.hidden = true;
      receiptModal.hidden = false;
      playDing();
    } catch (err) {
      showCheckoutError(err.message || "Gagal terhubung ke server. Pastikan server berjalan.");
    } finally {
      sendWaBtn.disabled = false;
      sendWaBtn.textContent = "✅ Kirim Pesanan";
    }
  });

  copyReceiptBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(receiptText.textContent);
      copyReceiptBtn.textContent = "✅ Tersalin!";
      setTimeout(() => {
        copyReceiptBtn.textContent = "📋 Salin Teks";
      }, 1500);
    } catch {
      // Fallback ignored
    }
  });

  closeReceiptBtn.addEventListener("click", () => {
    receiptModal.hidden = true;
    state.cart = [];
    updateCartBadge();
  });

  // Init
  renderAll();
})();
