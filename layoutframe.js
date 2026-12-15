(() => {
  const API_URL = "/api/layoutframes";
  const MAX_FILE_BYTES = 4 * 1024 * 1024;
  const MAX_IMAGE_PIXELS = 12_000_000;
  const MAX_SLOTS = 8;
  const loginView = document.getElementById("loginView");
  const editorView = document.getElementById("editorView");
  const loginForm = document.getElementById("loginForm");
  const loginStatus = document.getElementById("loginStatus");
  const passwordInput = document.getElementById("adminPassword");
  const layoutForm = document.getElementById("layoutForm");
  const fileInput = document.getElementById("layoutPng");
  const canvas = document.getElementById("layoutPreview");
  const context = canvas.getContext("2d");
  const previewPlaceholder = document.getElementById("previewPlaceholder");
  const slotCount = document.getElementById("slotCount");
  const undoButton = document.getElementById("undoSlot");
  const removeButton = document.getElementById("removeSlot");
  const saveButton = document.getElementById("saveLayout");
  const saveStatus = document.getElementById("saveStatus");
  const savedStatus = document.getElementById("savedStatus");
  const savedLayouts = document.getElementById("savedLayouts");

  let templateImage = null;
  let templateFile = null;
  let templateUrl = null;
  let slots = [];
  let selectedIndex = -1;
  let pointerAction = null;

  function setStatus(element, message, type = "") {
    element.textContent = message;
    element.classList.toggle("is-error", type === "error");
    element.classList.toggle("is-success", type === "success");
  }

  async function send(payload) {
    const response = await fetch(API_URL, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await response.json().catch(() => ({ error: "Server mengirim respons yang tidak valid." }));
    if (!response.ok) {
      const error = new Error(data.error || `Request gagal (HTTP ${response.status}).`);
      error.status = response.status;
      throw error;
    }
    return data;
  }

  async function getLayouts() {
    const response = await fetch(API_URL, { cache: "no-store", credentials: "same-origin" });
    const data = await response.json().catch(() => ({ error: "Server mengirim respons yang tidak valid." }));
    if (!response.ok) throw new Error(data.error || `Gagal memuat layout (HTTP ${response.status}).`);
    if (!Array.isArray(data.layouts)) throw new Error("Data layout dari server tidak valid.");
    return data.layouts;
  }

  function showEditor() {
    loginView.hidden = true;
    editorView.hidden = false;
    refreshPublishedLayouts();
  }

  async function refreshPublishedLayouts() {
    setStatus(savedStatus, "Memuat layout...");
    try {
      renderPublishedLayouts(await getLayouts());
      setStatus(savedStatus, "");
    } catch (error) {
      console.error("Gagal memuat custom layout:", error);
      setStatus(savedStatus, error.message, "error");
    }
  }

  function renderPublishedLayouts(layouts) {
    savedLayouts.replaceChildren();
    if (!layouts.length) {
      const empty = document.createElement("p");
      empty.textContent = "Belum ada custom layout.";
      savedLayouts.appendChild(empty);
      return;
    }

    layouts.forEach(layout => {
      const row = document.createElement("article");
      row.className = "saved-layout";
      const image = document.createElement("img");
      image.src = layout.imageUrl;
      image.alt = "";
      const details = document.createElement("div");
      const name = document.createElement("h3");
      name.textContent = layout.name;
      const summary = document.createElement("p");
      summary.textContent = `${layout.category} · ${layout.slots.length} foto`;
      details.append(name, summary);
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "admin-secondary";
      remove.textContent = "Delete";
      remove.setAttribute("aria-label", `Hapus layout ${layout.name}`);
      remove.addEventListener("click", async () => {
        if (!window.confirm(`Hapus layout "${layout.name}" dari Manual Mode?`)) return;
        remove.disabled = true;
        try {
          await send({ action: "delete", id: layout.id });
          setStatus(savedStatus, "Layout berhasil dihapus.", "success");
          await refreshPublishedLayouts();
        } catch (error) {
          remove.disabled = false;
          setStatus(savedStatus, error.message, "error");
        }
      });
      row.append(image, details, remove);
      savedLayouts.appendChild(row);
    });
  }

  function updateSlotControls() {
    const count = slots.length;
    slotCount.textContent = count ? `${count} area foto dibuat` : "Belum ada area foto";
    undoButton.disabled = count === 0;
    removeButton.disabled = selectedIndex < 0 || !slots[selectedIndex];
    saveButton.disabled = !templateImage || !templateFile || count === 0;
    undoButton.disabled = count === 0;
    drawPreview();
  }

  function drawPreview() {
    if (!templateImage) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(templateImage, 0, 0);

    slots.forEach((slot, index) => {
      const x = slot.x * canvas.width;
      const y = slot.y * canvas.height;
      const width = slot.width * canvas.width;
      const height = slot.height * canvas.height;
      const selected = index === selectedIndex;
      context.save();
      context.fillStyle = selected ? "rgba(143, 92, 165, .20)" : "rgba(47, 62, 70, .12)";
      context.fillRect(x, y, width, height);
      context.strokeStyle = selected ? "#8f5ca5" : "#2f3e46";
      context.lineWidth = Math.max(3, canvas.width / 500);
      context.setLineDash([context.lineWidth * 3, context.lineWidth * 2]);
      context.strokeRect(x, y, width, height);
      context.setLineDash([]);
      context.font = `700 ${Math.max(18, canvas.width / 45)}px sans-serif`;
      context.textBaseline = "top";
      context.fillStyle = "#2f3e46";
      context.fillText(`Photo ${index + 1}`, x + 8, y + 8, Math.max(20, width - 16));
      if (selected) {
        const handle = Math.max(18, canvas.width / 40);
        context.fillStyle = "#8f5ca5";
        context.fillRect(x + width - handle / 2, y + height - handle / 2, handle, handle);
      }
      context.restore();
    });
  }

  function toNormalizedPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height))
    };
  }

  function findSlot(point) {
    for (let index = slots.length - 1; index >= 0; index--) {
      const slot = slots[index];
      if (point.x >= slot.x && point.x <= slot.x + slot.width &&
          point.y >= slot.y && point.y <= slot.y + slot.height) return index;
    }
    return -1;
  }

  canvas.addEventListener("pointerdown", event => {
    if (!templateImage) return;
    const point = toNormalizedPoint(event);
    const hit = findSlot(point);
    const selected = slots[selectedIndex];
    const hitResizeHandle = selected &&
      Math.abs(point.x - selected.x - selected.width) <= 0.025 &&
      Math.abs(point.y - selected.y - selected.height) <= 0.025;

    canvas.setPointerCapture(event.pointerId);
    if (hitResizeHandle) {
      pointerAction = { mode: "resize", index: selectedIndex };
    } else if (hit >= 0) {
      selectedIndex = hit;
      pointerAction = {
        mode: "move",
        index: hit,
        start: point,
        original: { ...slots[hit] }
      };
    } else if (slots.length < MAX_SLOTS) {
      const slot = { x: point.x, y: point.y, width: 0, height: 0 };
      slots.push(slot);
      selectedIndex = slots.length - 1;
      pointerAction = { mode: "create", index: selectedIndex, start: point };
    } else {
      selectedIndex = -1;
      pointerAction = null;
    }
    updateSlotControls();
    event.preventDefault();
  });

  canvas.addEventListener("pointermove", event => {
    if (!pointerAction) return;
    const point = toNormalizedPoint(event);
    const slot = slots[pointerAction.index];
    if (pointerAction.mode === "create") {
      const start = pointerAction.start;
      slot.x = Math.min(start.x, point.x);
      slot.y = Math.min(start.y, point.y);
      slot.width = Math.abs(point.x - start.x);
      slot.height = Math.abs(point.y - start.y);
    } else if (pointerAction.mode === "move") {
      const deltaX = point.x - pointerAction.start.x;
      const deltaY = point.y - pointerAction.start.y;
      slot.x = Math.max(0, Math.min(1 - slot.width, pointerAction.original.x + deltaX));
      slot.y = Math.max(0, Math.min(1 - slot.height, pointerAction.original.y + deltaY));
    } else if (pointerAction.mode === "resize") {
      slot.width = Math.max(0.02, Math.min(1 - slot.x, point.x - slot.x));
      slot.height = Math.max(0.02, Math.min(1 - slot.y, point.y - slot.y));
    }
    drawPreview();
  });

  function finishPointerAction() {
    if (!pointerAction) return;
    if (pointerAction.mode === "create") {
      const slot = slots[pointerAction.index];
      if (slot.width < 0.02 || slot.height < 0.02) {
        slots.splice(pointerAction.index, 1);
        selectedIndex = -1;
        setStatus(saveStatus, "Area terlalu kecil. Drag kembali untuk membuat area yang lebih besar.", "error");
      } else {
        setStatus(saveStatus, "");
      }
    }
    pointerAction = null;
    updateSlotControls();
  }

  canvas.addEventListener("pointerup", finishPointerAction);
  canvas.addEventListener("pointercancel", finishPointerAction);

  function loadPng(file) {
    if (!file) return;
    setStatus(saveStatus, "");
    if (templateUrl) URL.revokeObjectURL(templateUrl);
    templateUrl = null;
    templateImage = null;
    templateFile = null;
    slots = [];
    selectedIndex = -1;
    canvas.hidden = true;
    previewPlaceholder.hidden = false;
    updateSlotControls();
    if (file.size > MAX_FILE_BYTES) {
      fileInput.value = "";
      setStatus(saveStatus, "Ukuran PNG maksimal 4 MB.", "error");
      updateSlotControls();
      return;
    }

    file.slice(0, 8).arrayBuffer().then(buffer => {
      const signature = Array.from(new Uint8Array(buffer)).join(",");
      if (signature !== "137,80,78,71,13,10,26,10") throw new Error("File harus berupa PNG yang valid.");
      const image = new Image();
      image.onload = () => {
        if (image.naturalWidth * image.naturalHeight > MAX_IMAGE_PIXELS) {
          URL.revokeObjectURL(image.src);
          fileInput.value = "";
          setStatus(saveStatus, "Dimensi PNG maksimal 12 megapiksel.", "error");
          updateSlotControls();
          return;
        }
        templateUrl = image.src;
        templateImage = image;
        templateFile = file;
        slots = [];
        selectedIndex = -1;
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        canvas.hidden = false;
        previewPlaceholder.hidden = true;
        setStatus(saveStatus, "PNG siap. Drag di area transparan untuk menandai setiap slot foto.", "success");
        updateSlotControls();
      };
      image.onerror = () => {
        URL.revokeObjectURL(image.src);
        fileInput.value = "";
        setStatus(saveStatus, "PNG tidak dapat dibuka.", "error");
        updateSlotControls();
      };
      image.src = URL.createObjectURL(file);
    }).catch(error => {
      fileInput.value = "";
      setStatus(saveStatus, error.message, "error");
      updateSlotControls();
    });
  }

  fileInput.addEventListener("change", () => loadPng(fileInput.files[0]));

  undoButton.addEventListener("click", () => {
    slots.pop();
    selectedIndex = slots.length - 1;
    updateSlotControls();
  });

  removeButton.addEventListener("click", () => {
    if (selectedIndex < 0) return;
    slots.splice(selectedIndex, 1);
    selectedIndex = -1;
    updateSlotControls();
  });

  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result);
        const separator = result.indexOf(",");
        if (separator < 0) return reject(new Error("Gagal membaca file PNG."));
        resolve(result.slice(separator + 1));
      };
      reader.onerror = () => reject(new Error("Gagal membaca file PNG."));
      reader.readAsDataURL(file);
    });
  }

  layoutForm.addEventListener("submit", async event => {
    event.preventDefault();
    if (!templateFile || !templateImage || slots.length === 0) {
      setStatus(saveStatus, "Pilih PNG dan tandai minimal satu area foto.", "error");
      return;
    }
    saveButton.disabled = true;
    setStatus(saveStatus, "Menyimpan layout...");
    try {
      const data = await send({
        action: "create",
        name: document.getElementById("layoutName").value,
        category: document.getElementById("layoutCategory").value,
        slots,
        pngBase64: await fileToBase64(templateFile)
      });
      setStatus(saveStatus, `Layout "${data.layout.name}" berhasil dipublikasikan.`, "success");
      layoutForm.reset();
      if (templateUrl) URL.revokeObjectURL(templateUrl);
      templateImage = null;
      templateFile = null;
      templateUrl = null;
      slots = [];
      selectedIndex = -1;
      canvas.hidden = true;
      previewPlaceholder.hidden = false;
      updateSlotControls();
      await refreshPublishedLayouts();
    } catch (error) {
      setStatus(saveStatus, error.message, "error");
    } finally {
      updateSlotControls();
    }
  });

  loginForm.addEventListener("submit", async event => {
    event.preventDefault();
    const submit = loginForm.querySelector("button[type='submit']");
    submit.disabled = true;
    setStatus(loginStatus, "Memeriksa password...");
    try {
      await send({ action: "login", password: passwordInput.value });
      loginForm.reset();
      setStatus(loginStatus, "");
      showEditor();
    } catch (error) {
      setStatus(loginStatus, error.message, "error");
    } finally {
      submit.disabled = false;
    }
  });

  document.getElementById("logoutButton").addEventListener("click", async () => {
    try {
      await send({ action: "logout" });
      editorView.hidden = true;
      loginView.hidden = false;
      passwordInput.focus();
    } catch (error) {
      setStatus(savedStatus, error.message, "error");
    }
  });

  document.getElementById("refreshLayouts").addEventListener("click", refreshPublishedLayouts);

  send({ action: "session" })
    .then(() => showEditor())
    .catch(error => {
      loginView.hidden = false;
      editorView.hidden = true;
      if (error.status !== 401) setStatus(loginStatus, error.message, "error");
    });
})();
