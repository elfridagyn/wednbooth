(() => {
  const $ = id => document.getElementById(id);
  const apiUrl = "/api/layoutframes";
  const maxPngBytes = 4 * 1024 * 1024;
  const photoAreaShapes = new Set(["rectangle", "oval", "star", "heart"]);
  let pendingWrites = 0;

  window.addEventListener("beforeunload", event => {
    if (!pendingWrites) return;
    event.preventDefault();
    event.returnValue = "";
  });

  function beginPendingWrite() {
    pendingWrites++;
  }

  function finishPendingWrite() {
    pendingWrites = Math.max(0, pendingWrites - 1);
  }

  function tracePhotoArea(context, shape, x, y, width, height) {
    context.beginPath();
    if (shape === "oval") {
      context.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
    } else if (shape === "star") {
      const centerX = x + width / 2;
      const centerY = y + height / 2;
      const outerRadius = Math.min(width, height) / 2;
      const innerRadius = outerRadius * .45;
      for (let point = 0; point < 10; point++) {
        const angle = -Math.PI / 2 + point * Math.PI / 5;
        const radius = point % 2 ? innerRadius : outerRadius;
        const pointX = centerX + Math.cos(angle) * radius;
        const pointY = centerY + Math.sin(angle) * radius;
        if (point === 0) context.moveTo(pointX, pointY);
        else context.lineTo(pointX, pointY);
      }
      context.closePath();
    } else if (shape === "heart") {
      const centerX = x + width / 2;
      context.moveTo(centerX, y + height);
      context.bezierCurveTo(x + width * .05, y + height * .58, x, y + height * .4, x, y + height * .25);
      context.bezierCurveTo(x, y + height * .05, x + width * .25, y, centerX, y + height * .22);
      context.bezierCurveTo(x + width * .75, y, x + width, y + height * .05, x + width, y + height * .25);
      context.bezierCurveTo(x + width, y + height * .4, x + width * .95, y + height * .58, centerX, y + height);
      context.closePath();
    } else {
      context.rect(x, y, width, height);
    }
  }

  function setStatus(element, message, isError = false, isPending = false) {
    element.textContent = message;
    element.classList.toggle("is-error", isError);
    element.classList.toggle("is-pending", isPending);
    element.classList.toggle("is-success", Boolean(message) && !isError && !isPending);
  }

  async function request(body, method = "POST") {
    const options = method === "GET"
      ? { cache: "no-store" }
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body)
        };
    const response = await fetch(apiUrl, options);
    let data;
    try {
      data = await response.json();
    } catch {
      data = {};
    }
    if (!response.ok) {
      const error = new Error(data.error || `Permintaan gagal (HTTP ${response.status}).`);
      error.status = response.status;
      throw error;
    }
    return data;
  }

  function readPngBase64(file) {
    if (!file || file.type !== "image/png" || !file.name.toLowerCase().endsWith(".png")) {
      return Promise.reject(new Error("Pilih file PNG."));
    }
    if (file.size > maxPngBytes) {
      return Promise.reject(new Error("Ukuran PNG maksimal 4 MB."));
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("File PNG tidak dapat dibaca."));
      reader.onload = () => {
        if (typeof reader.result !== "string") {
          reject(new Error("Isi file PNG tidak valid."));
          return;
        }
        resolve(reader.result.slice(reader.result.indexOf(",") + 1));
      };
      reader.readAsDataURL(file);
    });
  }

  function isValidAssetFile(file, type) {
    if (!file || file.size > maxPngBytes) return false;
    const extension = file.name.toLowerCase();
    if (type === "frame") {
      return (file.type === "image/png" && extension.endsWith(".png")) ||
        (file.type === "image/jpeg" && /\.(jpe?g)$/.test(extension));
    }
    return file.type === "image/png" && extension.endsWith(".png");
  }

  function readAssetBase64(file, type) {
    if (!isValidAssetFile(file, type)) {
      const formats = type === "frame" ? "PNG atau JPG" : "PNG";
      return Promise.reject(new Error(`Pilih file ${formats} maksimal 4 MB.`));
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("File gambar tidak dapat dibaca."));
      reader.onload = () => {
        if (typeof reader.result !== "string") {
          reject(new Error("Isi file gambar tidak valid."));
          return;
        }
        resolve(reader.result.slice(reader.result.indexOf(",") + 1));
      };
      reader.readAsDataURL(file);
    });
  }

  function createBadge() {
    const badge = document.createElement("span");
    badge.className = "new-badge";
    badge.textContent = "NEW";
    return badge;
  }

  function createAssetCard(asset, type) {
    const card = document.createElement("article");
    card.className = "saved-layout";
    const image = document.createElement("img");
    image.src = asset.imageUrl;
    image.alt = asset.name;
    image.loading = "lazy";
    const title = document.createElement("h3");
    title.textContent = asset.name;
    const details = document.createElement("p");
    const format = asset.contentType === "image/jpeg" ? "JPG" : "PNG";
    details.textContent = `${asset.category ? `${asset.category} · ` : ""}${format} · ${asset.width} × ${asset.height}`;
    if (asset.isNew) card.appendChild(createBadge());
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "admin-secondary";
    remove.textContent = "Hapus";
    remove.addEventListener("click", async () => {
      if (!confirm(`Hapus ${type === "frame" ? "frame" : "sticker"} "${asset.name}"?`)) return;
      remove.disabled = true;
      try {
        await request({ action: "deleteAsset", type, id: asset.id });
        await refreshAssets(type);
      } catch (error) {
        const statusId = type === "frame" ? "frameAssetStatus" : "stickerAssetStatus";
        setStatus($(statusId), error.message, true);
        remove.disabled = false;
      }
    });
    card.append(image, title, details, remove);
    return card;
  }

  async function refreshAssets(type) {
    const container = $(type === "frame" ? "frameAssets" : "stickerAssets");
    const status = $(type === "frame" ? "frameListStatus" : "stickerListStatus");
    const total = $(type === "frame" ? "frameTotal" : "stickerTotal");
    try {
      const data = await request(null, "GET");
      const assets = data.assets?.[type === "frame" ? "frames" : "stickers"];
      if (!Array.isArray(assets)) throw new Error("Daftar aset dari server tidak valid.");
      total.textContent = assets.length;
      setStatus(status, "");
      container.replaceChildren();
      if (!assets.length) {
        const empty = document.createElement("p");
        empty.textContent = type === "frame" ? "Belum ada frame tambahan." : "Belum ada sticker tambahan.";
        container.appendChild(empty);
        return;
      }
      assets.forEach(asset => container.appendChild(createAssetCard(asset, type)));
    } catch (error) {
      container.replaceChildren();
      setStatus(status, error.message, true);
    }
  }

  function drawEditableLayoutPreview(canvas, layout) {
    const scale = 220 / Math.max(layout.width, layout.height);
    canvas.width = Math.max(1, Math.round(layout.width * scale));
    canvas.height = Math.max(1, Math.round(layout.height * scale));
    const context = canvas.getContext("2d");
    const width = canvas.width;
    const height = canvas.height;
    const offsetX = 0;
    const offsetY = 0;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#f3b6c1";
    context.fillRect(offsetX, offsetY, width, height);
    layout.slots.forEach(slot => {
      const x = offsetX + slot.x * width;
      const y = offsetY + slot.y * height;
      const slotWidth = slot.width * width;
      const slotHeight = slot.height * height;
      tracePhotoArea(context, slot.shape || "rectangle", x, y, slotWidth, slotHeight);
      context.fillStyle = "rgba(255,255,255,.82)";
      context.fill();
      context.strokeStyle = "#6d347f";
      context.lineWidth = 2;
      context.stroke();
    });
  }

  async function refreshLayouts() {
    const container = $("savedLayouts");
    try {
      const data = await request(null, "GET");
      if (!Array.isArray(data.layouts)) throw new Error("Daftar layout dari server tidak valid.");
      container.replaceChildren();
      if (!data.layouts.length) {
        const empty = document.createElement("p");
        empty.textContent = "Belum ada layout terbit.";
        container.appendChild(empty);
        return;
      }
      data.layouts.forEach(layout => {
        const card = document.createElement("article");
        card.className = "saved-layout";
        const isEditable = layout.templateType === "editable";
        let preview;
        if (isEditable) {
          preview = document.createElement("canvas");
          preview.width = 240;
          preview.height = 240;
          preview.setAttribute("aria-label", `Pratinjau layout ${layout.name}`);
          drawEditableLayoutPreview(preview, layout);
        } else {
          preview = document.createElement("img");
          preview.src = layout.imageUrl;
          preview.alt = layout.name;
          preview.loading = "lazy";
        }
        const title = document.createElement("h3");
        title.textContent = layout.name;
        const details = document.createElement("p");
        details.textContent = `${layout.category} · ${layout.slots.length} foto · ${isEditable ? "Area foto" : "PNG"}`;
        if (layout.isNew) card.appendChild(createBadge());
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "admin-secondary";
        remove.textContent = "Hapus layout";
        remove.addEventListener("click", async () => {
          if (!confirm(`Hapus layout "${layout.name}"?`)) return;
          remove.disabled = true;
          try {
            await request({
              action: isEditable ? "deleteFrameLayout" : "delete",
              id: layout.id
            });
            await refreshLayouts();
          } catch (error) {
            setStatus($("savedStatus"), error.message, true);
            remove.disabled = false;
          }
        });
        card.append(preview, title, details, remove);
        container.appendChild(card);
      });
    } catch (error) {
      setStatus($("savedStatus"), error.message, true);
    }
  }

  function refreshAll() {
    refreshLayouts();
    refreshAssets("frame");
    refreshAssets("sticker");
  }

  function setAuthenticated(authenticated) {
    $("loginView").hidden = authenticated;
    $("editorView").hidden = !authenticated;
    if (authenticated) refreshAll();
  }

  $("loginForm").addEventListener("submit", async event => {
    event.preventDefault();
    const button = event.currentTarget.querySelector('[type="submit"]');
    button.disabled = true;
    setStatus($("loginStatus"), "Memeriksa password...");
    try {
      await request({ action: "login", password: $("adminPassword").value });
      $("loginForm").reset();
      setStatus($("loginStatus"), "");
      setAuthenticated(true);
    } catch (error) {
      setStatus($("loginStatus"), error.message, true);
    } finally {
      button.disabled = false;
    }
  });

  $("logoutButton").addEventListener("click", async () => {
    try {
      await request({ action: "logout" });
      setAuthenticated(false);
      setStatus($("loginStatus"), "Kamu sudah keluar.");
    } catch (error) {
      setStatus($("savedStatus"), error.message, true);
    }
  });

  const layoutForm = $("layoutForm");
  const layoutFile = $("layoutPng");
  const layoutName = $("layoutName");
  const canvas = $("layoutPreview");
  const context = canvas.getContext("2d");
  function duplicatePhotoArea(area) {
    const offset = .02;
    return {
      ...area,
      x: area.x + area.width + offset <= 1 ? area.x + offset : Math.max(0, area.x - offset),
      y: area.y + area.height + offset <= 1 ? area.y + offset : Math.max(0, area.y - offset)
    };
  }

  let templateImage = null;
  let slots = [];
  let selectedSlot = -1;
  let pointerDrag = null;

  function updateLayoutControls() {
    $("slotCount").textContent = slots.length ? `${slots.length} area foto` : "Belum ada area foto";
    $("undoSlot").disabled = slots.length === 0;
    $("duplicateSlot").disabled = selectedSlot < 0 || slots.length >= 8;
    $("removeSlot").disabled = selectedSlot < 0;
    $("slotShape").disabled = selectedSlot < 0;
    $("slotShape").value = selectedSlot < 0 ? "rectangle" : slots[selectedSlot].shape || "rectangle";
    $("saveLayout").disabled = !templateImage || !layoutName.value.trim() || slots.length === 0;
  }

  function drawPreview() {
    if (!templateImage) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(templateImage, 0, 0, canvas.width, canvas.height);
    slots.forEach((slot, index) => {
      const x = slot.x * canvas.width;
      const y = slot.y * canvas.height;
      const width = slot.width * canvas.width;
      const height = slot.height * canvas.height;
      tracePhotoArea(context, slot.shape || "rectangle", x, y, width, height);
      context.fillStyle = "rgba(143,92,165,.25)";
      context.fill();
      context.strokeStyle = index === selectedSlot ? "#6d347f" : "#8f5ca5";
      context.lineWidth = Math.max(2, canvas.width / 300);
      context.stroke();
      const handleSize = Math.max(10, Math.min(canvas.width, canvas.height) * .018);
      context.fillStyle = "#8f5ca5";
      context.fillRect(x + width - handleSize / 2, y + height - handleSize / 2, handleSize, handleSize);
    });
    canvas.hidden = false;
    $("previewPlaceholder").hidden = true;
    updateLayoutControls();
  }

  function pointerPoint(event) {
    const bounds = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width)),
      y: Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height))
    };
  }

  canvas.addEventListener("pointerdown", event => {
    if (!templateImage) return;
    event.preventDefault();
    const point = pointerPoint(event);
    let hit = -1;
    for (let index = slots.length - 1; index >= 0; index--) {
      const slot = slots[index];
      if (point.x >= slot.x && point.x <= slot.x + slot.width &&
          point.y >= slot.y && point.y <= slot.y + slot.height) {
        hit = index;
        break;
      }
    }
    if (hit >= 0) {
      selectedSlot = hit;
      const slot = slots[hit];
      const isResize = Math.abs(point.x - slot.x - slot.width) < .045 &&
        Math.abs(point.y - slot.y - slot.height) < .045;
      pointerDrag = {
        mode: isResize ? "resize" : "move",
        index: hit,
        start: point,
        initial: { ...slot }
      };
    } else {
      if (slots.length >= 8) {
        setStatus($("saveStatus"), "Maksimal 8 area foto.", true);
        return;
      }
      slots.push({ x: point.x, y: point.y, width: 0, height: 0, shape: "rectangle" });
      selectedSlot = slots.length - 1;
      pointerDrag = { mode: "create", index: selectedSlot, start: point };
      setStatus($("saveStatus"), "");
    }
    canvas.setPointerCapture(event.pointerId);
    drawPreview();
  });

  canvas.addEventListener("pointermove", event => {
    if (!pointerDrag) return;
    const point = pointerPoint(event);
    const slot = slots[pointerDrag.index];
    if (pointerDrag.mode === "create") {
      slot.x = Math.min(pointerDrag.start.x, point.x);
      slot.y = Math.min(pointerDrag.start.y, point.y);
      slot.width = Math.abs(point.x - pointerDrag.start.x);
      slot.height = Math.abs(point.y - pointerDrag.start.y);
    } else if (pointerDrag.mode === "move") {
      const dx = point.x - pointerDrag.start.x;
      const dy = point.y - pointerDrag.start.y;
      slot.x = Math.max(0, Math.min(1 - slot.width, pointerDrag.initial.x + dx));
      slot.y = Math.max(0, Math.min(1 - slot.height, pointerDrag.initial.y + dy));
    } else {
      slot.width = Math.max(.01, Math.min(1 - slot.x, point.x - slot.x));
      slot.height = Math.max(.01, Math.min(1 - slot.y, point.y - slot.y));
    }
    drawPreview();
  });

  function finishPointer(event) {
    if (!pointerDrag) return;
    if (pointerDrag.mode === "create") {
      const slot = slots[pointerDrag.index];
      if (slot.width < .01 || slot.height < .01) {
        slots.splice(pointerDrag.index, 1);
        selectedSlot = -1;
      }
    }
    pointerDrag = null;
    drawPreview();
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  }
  canvas.addEventListener("pointerup", finishPointer);
  canvas.addEventListener("pointercancel", finishPointer);

  $("undoSlot").addEventListener("click", () => {
    slots.pop();
    selectedSlot = slots.length - 1;
    drawPreview();
  });
  $("duplicateSlot").addEventListener("click", () => {
    if (selectedSlot < 0 || slots.length >= 8) return;
    slots.push(duplicatePhotoArea(slots[selectedSlot]));
    selectedSlot = slots.length - 1;
    setStatus($("saveStatus"), "");
    drawPreview();
  });
  $("removeSlot").addEventListener("click", () => {
    if (selectedSlot < 0) return;
    slots.splice(selectedSlot, 1);
    selectedSlot = -1;
    drawPreview();
  });
  $("slotShape").addEventListener("change", () => {
    if (selectedSlot < 0) return;
    slots[selectedSlot].shape = photoAreaShapes.has($("slotShape").value)
      ? $("slotShape").value
      : "rectangle";
    drawPreview();
  });

  layoutName.addEventListener("input", updateLayoutControls);
  layoutFile.addEventListener("change", () => {
    const file = layoutFile.files[0];
    $("fileName").textContent = file?.name || "Klik atau tarik PNG ke sini";
    slots = [];
    selectedSlot = -1;
    templateImage = null;
    canvas.hidden = true;
    $("previewPlaceholder").hidden = false;
    updateLayoutControls();
    setStatus($("saveStatus"), "");
    if (!file) return;
    if (file.size > maxPngBytes || file.type !== "image/png" || !file.name.toLowerCase().endsWith(".png")) {
      setStatus($("saveStatus"), "Pilih PNG maksimal 4 MB.", true);
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      if (image.naturalWidth * image.naturalHeight > 12_000_000) {
        setStatus($("saveStatus"), "Dimensi PNG maksimal 12 megapiksel.", true);
        return;
      }
      templateImage = image;
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      drawPreview();
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setStatus($("saveStatus"), "PNG tidak dapat dibuka.", true);
    };
    image.src = objectUrl;
  });

  layoutForm.addEventListener("submit", async event => {
    event.preventDefault();
    const file = layoutFile.files[0];
    if (!file || !templateImage || !slots.length) return;
    const submit = $("saveLayout");
    submit.disabled = true;
    beginPendingWrite();
    layoutForm.setAttribute("aria-busy", "true");
    setStatus($("saveStatus"), "Layout belum terunggah. Sedang mengunggah—jangan refresh atau tutup halaman; tunggu konfirmasi berhasil.", false, true);
    try {
      const pngBase64 = await readPngBase64(file);
      const result = await request({
        action: "create",
        name: layoutName.value,
        category: $("layoutCategory").value,
        slots: slots.map(slot => ({
          x: slot.x,
          y: slot.y,
          width: slot.width,
          height: slot.height,
          shape: slot.shape || "rectangle"
        })),
        pngBase64
      });
      layoutForm.reset();
      templateImage = null;
      slots = [];
      selectedSlot = -1;
      canvas.hidden = true;
      $("previewPlaceholder").hidden = false;
      updateLayoutControls();
      setStatus($("saveStatus"), `Layout "${result.layout.name}" berhasil diterbitkan.`);
      await refreshLayouts();
    } catch (error) {
      setStatus($("saveStatus"), error.message, true);
    } finally {
      layoutForm.removeAttribute("aria-busy");
      finishPendingWrite();
      updateLayoutControls();
    }
  });

  const frameLayoutForm = $("frameLayoutForm");
  const frameLayoutCanvas = $("frameLayoutPreview");
  const frameLayoutContext = frameLayoutCanvas.getContext("2d");
  const frameLayoutName = $("frameLayoutName");
  const frameLayoutPreset = $("frameLayoutPreset");
  const frameLayoutOrientation = $("frameLayoutOrientation");
  const frameLayoutDimensions = $("frameLayoutDimensions");
  const frameLayoutSizePresets = {
    single: { width: 680, height: 548 },
    "two-strip": { width: 680, height: 1134 },
    "three-strip": { width: 680, height: 1608 },
    "three-tall-strip": { width: 680, height: 2358 },
    "four-strip": { width: 680, height: 2082 },
    "four-grid": { width: 1064, height: 1514 },
    "six-grid": { width: 1064, height: 1338 }
  };
  let frameLayoutSlots = [];
  let selectedFrameSlot = -1;
  let framePointerDrag = null;

  function getFrameDimensions() {
    const preset = frameLayoutSizePresets[frameLayoutPreset.value];
    if (!preset || !["portrait", "landscape"].includes(frameLayoutOrientation.value)) return null;
    let { width, height } = preset;
    const isPortrait = frameLayoutOrientation.value === "portrait";
    if ((isPortrait && width > height) || (!isPortrait && width < height)) {
      [width, height] = [height, width];
    }
    return Number.isInteger(width) && Number.isInteger(height) &&
      width >= 100 && height >= 100 && width <= 4000 && height <= 4000 &&
      width * height <= 12_000_000 ? { width, height } : null;
  }

  function updateFrameLayoutControls() {
    $("frameLayoutSlotCount").textContent = frameLayoutSlots.length
      ? `${frameLayoutSlots.length} area foto`
      : "Belum ada area foto";
    $("undoFrameSlot").disabled = frameLayoutSlots.length === 0;
    $("duplicateFrameSlot").disabled = selectedFrameSlot < 0 || frameLayoutSlots.length >= 8;
    $("removeFrameSlot").disabled = selectedFrameSlot < 0;
    $("frameSlotShape").disabled = selectedFrameSlot < 0;
    $("frameSlotShape").value = selectedFrameSlot < 0
      ? "rectangle"
      : frameLayoutSlots[selectedFrameSlot].shape || "rectangle";
    $("saveFrameLayout").disabled = !frameLayoutName.value.trim() ||
      !getFrameDimensions() || frameLayoutSlots.length === 0;
  }

  function drawFrameEditor() {
    frameLayoutContext.clearRect(0, 0, frameLayoutCanvas.width, frameLayoutCanvas.height);
    frameLayoutContext.strokeStyle = "#8f5ca5";
    frameLayoutContext.lineWidth = Math.max(2, frameLayoutCanvas.width / 300);
    frameLayoutContext.strokeRect(0, 0, frameLayoutCanvas.width, frameLayoutCanvas.height);
    frameLayoutSlots.forEach((slot, index) => {
      const x = slot.x * frameLayoutCanvas.width;
      const y = slot.y * frameLayoutCanvas.height;
      const width = slot.width * frameLayoutCanvas.width;
      const height = slot.height * frameLayoutCanvas.height;
      tracePhotoArea(frameLayoutContext, slot.shape || "rectangle", x, y, width, height);
      frameLayoutContext.fillStyle = "rgba(143,92,165,.25)";
      frameLayoutContext.fill();
      frameLayoutContext.strokeStyle = index === selectedFrameSlot ? "#6d347f" : "#8f5ca5";
      frameLayoutContext.lineWidth = Math.max(2, frameLayoutCanvas.width / 300);
      frameLayoutContext.stroke();
      const handleSize = Math.max(10, Math.min(frameLayoutCanvas.width, frameLayoutCanvas.height) * .018);
      frameLayoutContext.fillStyle = "#8f5ca5";
      frameLayoutContext.fillRect(x + width - handleSize / 2, y + height - handleSize / 2, handleSize, handleSize);
    });
    updateFrameLayoutControls();
  }

  function resizeFrameEditor() {
    const dimensions = getFrameDimensions();
    if (!dimensions) {
      setStatus($("frameLayoutStatus"), "Ukuran frame harus 100–4000 px dan maksimal 12 megapiksel.", true);
      updateFrameLayoutControls();
      return;
    }
    frameLayoutDimensions.textContent = `Ukuran kanvas: ${dimensions.width} × ${dimensions.height} px`;
    frameLayoutCanvas.width = dimensions.width;
    frameLayoutCanvas.height = dimensions.height;
    setStatus($("frameLayoutStatus"), "");
    drawFrameEditor();
  }

  function framePointerPoint(event) {
    const bounds = frameLayoutCanvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width)),
      y: Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height))
    };
  }

  frameLayoutCanvas.addEventListener("pointerdown", event => {
    event.preventDefault();
    const point = framePointerPoint(event);
    let hit = -1;
    for (let index = frameLayoutSlots.length - 1; index >= 0; index--) {
      const slot = frameLayoutSlots[index];
      if (point.x >= slot.x && point.x <= slot.x + slot.width &&
          point.y >= slot.y && point.y <= slot.y + slot.height) {
        hit = index;
        break;
      }
    }
    if (hit >= 0) {
      selectedFrameSlot = hit;
      const slot = frameLayoutSlots[hit];
      const isResize = Math.abs(point.x - slot.x - slot.width) < .045 &&
        Math.abs(point.y - slot.y - slot.height) < .045;
      framePointerDrag = {
        mode: isResize ? "resize" : "move",
        index: hit,
        start: point,
        initial: { ...slot }
      };
    } else {
      if (frameLayoutSlots.length >= 8) {
        setStatus($("frameLayoutStatus"), "Maksimal 8 area foto.", true);
        return;
      }
      frameLayoutSlots.push({ x: point.x, y: point.y, width: 0, height: 0, shape: "rectangle" });
      selectedFrameSlot = frameLayoutSlots.length - 1;
      framePointerDrag = { mode: "create", index: selectedFrameSlot, start: point };
      setStatus($("frameLayoutStatus"), "");
    }
    frameLayoutCanvas.setPointerCapture(event.pointerId);
    drawFrameEditor();
  });

  frameLayoutCanvas.addEventListener("pointermove", event => {
    if (!framePointerDrag) return;
    const point = framePointerPoint(event);
    const slot = frameLayoutSlots[framePointerDrag.index];
    if (framePointerDrag.mode === "create") {
      slot.x = Math.min(framePointerDrag.start.x, point.x);
      slot.y = Math.min(framePointerDrag.start.y, point.y);
      slot.width = Math.abs(point.x - framePointerDrag.start.x);
      slot.height = Math.abs(point.y - framePointerDrag.start.y);
    } else if (framePointerDrag.mode === "move") {
      const dx = point.x - framePointerDrag.start.x;
      const dy = point.y - framePointerDrag.start.y;
      slot.x = Math.max(0, Math.min(1 - slot.width, framePointerDrag.initial.x + dx));
      slot.y = Math.max(0, Math.min(1 - slot.height, framePointerDrag.initial.y + dy));
    } else {
      slot.width = Math.max(.01, Math.min(1 - slot.x, point.x - slot.x));
      slot.height = Math.max(.01, Math.min(1 - slot.y, point.y - slot.y));
    }
    drawFrameEditor();
  });

  function finishFramePointer(event) {
    if (!framePointerDrag) return;
    if (framePointerDrag.mode === "create") {
      const slot = frameLayoutSlots[framePointerDrag.index];
      if (slot.width < .01 || slot.height < .01) {
        frameLayoutSlots.splice(framePointerDrag.index, 1);
        selectedFrameSlot = -1;
      }
    }
    framePointerDrag = null;
    drawFrameEditor();
    if (frameLayoutCanvas.hasPointerCapture(event.pointerId)) {
      frameLayoutCanvas.releasePointerCapture(event.pointerId);
    }
  }
  frameLayoutCanvas.addEventListener("pointerup", finishFramePointer);
  frameLayoutCanvas.addEventListener("pointercancel", finishFramePointer);

  $("undoFrameSlot").addEventListener("click", () => {
    frameLayoutSlots.pop();
    selectedFrameSlot = frameLayoutSlots.length - 1;
    drawFrameEditor();
  });
  $("duplicateFrameSlot").addEventListener("click", () => {
    if (selectedFrameSlot < 0 || frameLayoutSlots.length >= 8) return;
    frameLayoutSlots.push(duplicatePhotoArea(frameLayoutSlots[selectedFrameSlot]));
    selectedFrameSlot = frameLayoutSlots.length - 1;
    setStatus($("frameLayoutStatus"), "");
    drawFrameEditor();
  });
  $("removeFrameSlot").addEventListener("click", () => {
    if (selectedFrameSlot < 0) return;
    frameLayoutSlots.splice(selectedFrameSlot, 1);
    selectedFrameSlot = -1;
    drawFrameEditor();
  });
  $("frameSlotShape").addEventListener("change", () => {
    if (selectedFrameSlot < 0) return;
    frameLayoutSlots[selectedFrameSlot].shape = photoAreaShapes.has($("frameSlotShape").value)
      ? $("frameSlotShape").value
      : "rectangle";
    drawFrameEditor();
  });
  frameLayoutName.addEventListener("input", updateFrameLayoutControls);
  frameLayoutPreset.addEventListener("change", resizeFrameEditor);
  frameLayoutOrientation.addEventListener("change", resizeFrameEditor);

  frameLayoutForm.addEventListener("submit", async event => {
    event.preventDefault();
    const dimensions = getFrameDimensions();
    if (!dimensions || !frameLayoutSlots.length) return;
    const submit = $("saveFrameLayout");
    submit.disabled = true;
    beginPendingWrite();
    frameLayoutForm.setAttribute("aria-busy", "true");
    setStatus($("frameLayoutStatus"), "Layout belum tersimpan. Sedang menyimpan—jangan refresh atau tutup halaman; tunggu konfirmasi berhasil.", false, true);
    try {
      const result = await request({
        action: "createFrameLayout",
        name: frameLayoutName.value,
        category: $("frameLayoutCategory").value,
        ...dimensions,
        slots: frameLayoutSlots.map(slot => ({
          x: slot.x,
          y: slot.y,
          width: slot.width,
          height: slot.height,
          shape: slot.shape || "rectangle"
        }))
      });
      frameLayoutForm.reset();
      frameLayoutSlots = [];
      selectedFrameSlot = -1;
      resizeFrameEditor();
      setStatus($("frameLayoutStatus"), `Layout "${result.frameLayout.name}" berhasil disimpan.`);
      await refreshLayouts();
    } catch (error) {
      setStatus($("frameLayoutStatus"), error.message, true);
    } finally {
      frameLayoutForm.removeAttribute("aria-busy");
      finishPendingWrite();
      updateFrameLayoutControls();
    }
  });
  resizeFrameEditor();

  function setupAssetForm(type) {
    const prefix = type === "frame" ? "frame" : "sticker";
    const form = $(`${prefix}AssetForm`);
    const input = $(`${prefix}AssetFile`);
    const name = $(`${prefix}AssetName`);
    const fileName = $(`${prefix}FileName`);
    const status = $(`${prefix}AssetStatus`);
    const preview = $(`${prefix}AssetPreview`);
    const previewPlaceholder = $(`${prefix}PreviewPlaceholder`);
    const defaultFileName = type === "frame" ? "Klik atau tarik PNG/JPG ke sini" : "Klik atau tarik PNG ke sini";
    let previewUrl = null;

    function showPreview(file) {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = null;
      if (!file || !isValidAssetFile(file, type)) {
        preview.removeAttribute("src");
        preview.hidden = true;
        previewPlaceholder.hidden = false;
        return;
      }
      previewUrl = URL.createObjectURL(file);
      preview.src = previewUrl;
      preview.hidden = false;
      previewPlaceholder.hidden = true;
    }

    input.addEventListener("change", () => {
      const file = input.files[0];
      fileName.textContent = file?.name || defaultFileName;
      showPreview(file);
      if (file && (!name.value.trim() || name.value === name.dataset.autoName)) {
        name.value = file.name.replace(/\.(?:png|jpe?g)$/i, "").slice(0, 60);
        name.dataset.autoName = name.value;
      }
      if (file && !isValidAssetFile(file, type)) {
        setStatus(status, type === "frame"
          ? "Frame harus PNG/JPG dan maksimal 4 MB."
          : "Sticker harus PNG dan maksimal 4 MB.", true);
      } else {
        setStatus(status, "");
      }
    });
    preview.addEventListener("error", () => {
      setStatus(status, "Pratinjau gambar tidak dapat ditampilkan.", true);
    });
    name.addEventListener("input", () => {
      if (name.value !== name.dataset.autoName) delete name.dataset.autoName;
    });
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const file = input.files[0];
      const submit = form.querySelector('[type="submit"]');
      submit.disabled = true;
      beginPendingWrite();
      form.setAttribute("aria-busy", "true");
      setStatus(
        status,
        `${type === "frame" ? "Frame" : "Sticker"} belum terunggah. Sedang mengunggah—jangan refresh atau tutup halaman; tunggu konfirmasi berhasil.`,
        false,
        true
      );
      try {
        const imageBase64 = await readAssetBase64(file, type);
        const result = await request({
          action: "createAsset",
          type,
          name: name.value,
          imageBase64,
          contentType: file.type,
          ...(type === "sticker" ? { category: $(`${prefix}AssetCategory`).value } : {})
        });
        form.reset();
        delete name.dataset.autoName;
        fileName.textContent = defaultFileName;
        showPreview(null);
        setStatus(status, `${type === "frame" ? "Frame" : "Sticker"} "${result.asset.name}" berhasil ditambahkan.`);
        await refreshAssets(type);
      } catch (error) {
        setStatus(status, error.message, true);
      } finally {
        form.removeAttribute("aria-busy");
        finishPendingWrite();
        submit.disabled = false;
      }
    });
  }

  setupAssetForm("frame");
  setupAssetForm("sticker");

  async function initialize() {
    try {
      await request({ action: "session" });
      setAuthenticated(true);
    } catch (error) {
      if (error.status !== 401) setStatus($("loginStatus"), error.message, true);
    }
  }
  initialize();
})();
