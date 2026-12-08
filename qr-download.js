
/* =========================================================
   QR DOWNLOAD - wednbOOth
   Dimuat SETELAH script.js dan library qrcodejs.

   Alur:
   1. Export hasil photobooth
   2. Upload ke /api/upload
   3. Generate QR Code
   4. Scan QR menggunakan HP untuk download

   File tersedia selama 24 jam.
   ========================================================= */

(function initQrDownload() {
    "use strict";

    const MAX_BYTES = 6 * 1024 * 1024; // Maksimal 6 MB (batas Netlify Functions)
    let exporting = false;

    /* ---------- STYLE ---------- */

    const style = document.createElement("style");

    style.textContent = `
        /* QR Download Button */
        .btn.download-button.qr-download-btn {
            background: #f3b6c1;
            background-image: none;
            border-color: #7a4a5c;
            color: #2f2a2c;
        }

        .btn.download-button.qr-download-btn:hover:not(:disabled) {
            background: #eea3b2;
            border-color: #eea3b2;
        }

        .btn.download-button.qr-download-btn:disabled {
            opacity: .6;
        }

        /* Dialog */
        .qr-dialog {
            border: none;
            padding: 0;
            background: transparent;
            color: #2f2a2c;
            width: min(92vw, 340px);
            overflow: visible;
            isolation: isolate;
        }

        .qr-dialog[open] {
            animation: qr-pop .28s cubic-bezier(.2, .8, .2, 1);
        }

        .qr-dialog::backdrop {
            background: rgba(0, 0, 0, .45);
        }

        /* Glass Card */
        .qr-card {
            position: relative;
            padding: 28px 20px 22px;
            text-align: center;
            border-radius: 28px;
            background: linear-gradient(
                135deg,
                rgba(255, 255, 255, .55),
                rgba(255, 255, 255, .2)
            );
            border: 1px solid rgba(255, 255, 255, .65);
            box-shadow:
                0 8px 32px rgba(80, 40, 90, .25),
                inset 0 1px 0 rgba(255, 255, 255, .8);
            -webkit-backdrop-filter: blur(20px) saturate(170%);
            backdrop-filter: blur(20px) saturate(170%);
        }

        .qr-card h2 {
            margin: 0 0 4px;
            font-size: 1.15rem;
        }

        .qr-sub {
            margin: 0 0 14px;
            font-size: .85rem;
            opacity: .75;
        }

        /* QR Code */
        .qr-box {
            display: none;
            justify-content: center;
            align-items: center;
            margin: 0 auto;
            width: fit-content;
            max-width: 100%;
            padding: 10px;
            background: #fff;
            border-radius: 18px;
            border: 1px solid rgba(255, 255, 255, .9);
            box-shadow: 0 6px 20px rgba(80, 40, 90, .18);
        }

        .qr-box img,
        .qr-box canvas {
            max-width: 100%;
            height: auto;
        }

        /* Status */
        .qr-status {
            margin: 12px 0 0;
            font-size: .85rem;
            min-height: 1.2em;
        }

        .qr-status.is-error {
            color: #b00020;
        }

        /* Direct Download Link */
        .qr-link {
            display: block;
            margin-top: 8px;
            font-size: .72rem;
            word-break: break-all;
            color: inherit;
            opacity: .7;
        }

        /* Logo */
        .qr-logo {
            display: block;
            width: auto;
            max-width: 130px;
            max-height: 56px;
            margin: 0 auto 10px;
            object-fit: contain;
        }

        /* Close Button */
        .qr-x {
            position: absolute;
            top: 12px;
            right: 12px;
            width: 34px;
            height: 34px;
            padding: 0;
            display: grid;
            place-items: center;
            border-radius: 50%;
            cursor: pointer;
            color: inherit;
            border: 1px solid rgba(255, 255, 255, .7);
            background: rgba(255, 255, 255, .45);
            -webkit-backdrop-filter: blur(8px);
            backdrop-filter: blur(8px);
            transition: background .2s ease, transform .2s ease;
        }

        .qr-x svg {
            width: 16px;
            height: 16px;
            fill: none;
            stroke: currentColor;
            stroke-width: 2.4;
            stroke-linecap: round;
        }

        .qr-x:hover {
            background: rgba(255, 255, 255, .75);
        }

        .qr-x:active {
            transform: scale(.92);
        }

        .qr-x:focus-visible {
            outline: 2px solid #2f2a2c;
            outline-offset: 2px;
        }

        /* Animation */
        @keyframes qr-pop {
            from {
                opacity: 0;
                transform: translateY(8px) scale(.94);
            }

            to {
                opacity: 1;
                transform: none;
            }
        }

        @media (prefers-reduced-motion: reduce) {
            .qr-dialog[open] {
                animation: none;
            }
        }

        /* Fallback Browser */
        @supports not (
            (backdrop-filter: blur(1px)) or
            (-webkit-backdrop-filter: blur(1px))
        ) {
            .qr-card {
                background: rgba(255, 255, 255, .88);
            }
        }
    `;

    document.head.appendChild(style);


    /* ---------- QR DOWNLOAD BUTTON ---------- */

    const qrButton = document.createElement("button");

    qrButton.id = "downloadQr";
    qrButton.type = "button";
    qrButton.className =
        "btn download-button download-primary qr-download-btn";

    qrButton.style.display = "none";
    qrButton.disabled = true;

    qrButton.innerHTML =
        '<svg class="download-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
        '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM20 14v3M14 20h3M20 20v1"></path></svg>' +
        "<span>QR Download</span>";

    downloadSelected.insertAdjacentElement("afterend", qrButton);


    /* ---------- MATCH DOWNLOAD BUTTON SHAPE ---------- */

    const SHAPE_PROPS = [
        "boxSizing", "width", "minWidth", "maxWidth", "height", "minHeight",
        "flexGrow", "flexShrink", "flexBasis", "alignSelf",
        "marginLeft", "marginRight",
        "paddingTop", "paddingRight", "paddingBottom", "paddingLeft",
        "borderTopWidth", "borderRightWidth", "borderBottomWidth", "borderLeftWidth",
        "borderTopStyle", "borderRightStyle", "borderBottomStyle", "borderLeftStyle",
        "borderTopLeftRadius", "borderTopRightRadius",
        "borderBottomRightRadius", "borderBottomLeftRadius",
        "alignItems", "justifyContent", "gap",
        "fontFamily", "fontSize", "fontWeight", "fontStyle",
        "letterSpacing", "textTransform", "lineHeight",
        "cursor", "transition"
    ];

    function recolorShadow(shadow) {
        if (!shadow || shadow === "none") return shadow;

        return shadow.replace(/rgba?\([^)]*\)/g, color => {
            const parts = color.match(/[\d.]+/g) || [];
            const alpha = parts[3] === undefined ? 1 : parseFloat(parts[3]);

            return alpha >= 0.5
                ? `rgba(122, 74, 92, ${alpha})`
                : color;
        });
    }

    function matchDownloadShape() {
        const computed = getComputedStyle(downloadSelected);

        if (computed.display === "none") return;

        SHAPE_PROPS.forEach(prop => {
            qrButton.style[prop] = computed[prop];
        });

        qrButton.style.boxShadow = recolorShadow(computed.boxShadow);
        qrButton.style.marginTop = "10px";
    }

    if ("ResizeObserver" in window) {
        new ResizeObserver(matchDownloadShape).observe(downloadSelected);
    }


    /* ---------- QR DIALOG ---------- */

    const dialog = document.createElement("dialog");

    dialog.className = "qr-dialog";
    dialog.setAttribute("aria-labelledby", "qrTitle");

    dialog.innerHTML = `
        <div class="qr-card">

            <button class="qr-x" type="button" aria-label="Tutup">
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d="M6 6l12 12M18 6L6 18"></path>
                </svg>
            </button>

            <img class="qr-logo" src="LOGO.png" alt="wednbOOth">

            <h2 id="qrTitle">Scan & Save Your Memories!</h2>

            <p class="qr-sub">
                Your favorite moments are just one scan away ♡
            </p>

            <div class="qr-box"></div>

            <p class="qr-status" role="status" aria-live="polite"></p>

            <a class="qr-link" target="_blank" rel="noopener" hidden></a>

            <p class="qr-sub" style="margin: 10px 0 0; font-size: .72rem;">
                Your photos will be available for 24 hours.
            </p>

        </div>
    `;

    document.body.appendChild(dialog);

    const qrBox = dialog.querySelector(".qr-box");
    const qrStatus = dialog.querySelector(".qr-status");
    const qrLink = dialog.querySelector(".qr-link");


    /* ---------- DIALOG EVENTS ---------- */

    dialog.querySelector(".qr-x").addEventListener("click", () => {
        dialog.close();
    });

    dialog.addEventListener("click", event => {
        if (event.target === dialog) {
            dialog.close();
        }
    });


    /* ---------- STATUS ---------- */

    function setStatus(message, isError = false) {
        qrStatus.textContent = message;
        qrStatus.classList.toggle("is-error", isError);
    }

    function openDialog(message) {
        qrBox.replaceChildren();
        qrBox.style.display = "none";

        qrLink.hidden = true;
        qrLink.removeAttribute("href");

        setStatus(message);

        if (!dialog.open) {
            dialog.showModal();
        }
    }


    /* ---------- GENERATE QR ---------- */

    function renderQr(url) {
        if (typeof QRCode !== "function") {
            throw new Error("QR Code library belum termuat.");
        }

        if (
            typeof url !== "string" ||
            !/^https?:\/\//i.test(url)
        ) {
            throw new Error("Link download tidak valid.");
        }

        qrBox.replaceChildren();
        qrBox.style.display = "flex";

        new QRCode(qrBox, {
            text: url,
            width: 216,
            height: 216,
            colorDark: "#000000",
            colorLight: "#ffffff",
            correctLevel: QRCode.CorrectLevel.M
        });

        qrLink.href = url;
        qrLink.textContent = "Can't scan? Tap here to download instead.";
        qrLink.hidden = false;
    }


    /* ---------- EXPORT SELECTED FORMAT ---------- */

    async function buildExport() {

        // JPG Photo
        if (currentResultFormat === "photo") {
            const canvas = await createStrip();

            const blob = await new Promise((resolve, reject) => {
                canvas.toBlob(
                    result => {
                        result
                            ? resolve(result)
                            : reject(new Error("Failed to create JPG."));
                    },
                    "image/jpeg",
                    0.92
                );
            });

            return blob;
        }

        // Live Photo
        if (
            currentResultFormat === "live" &&
            livePhotoClips.length
        ) {
            const result = await createFramedLivePhoto();
            return result.blob;
        }

        // GIF
        if (
            currentResultFormat === "gif" &&
            gifDataUrl
        ) {
            return dataUrlToBlob(gifDataUrl);
        }

        throw new Error("The selected photo format is not available.");
    }

    async function compressJpegBlob(blob) {
        const imageUrl = URL.createObjectURL(blob);

        try {
            const image = await loadImage(imageUrl);
            const canvas = document.createElement("canvas");
            let quality = 0.82;
            let scale = 1;

            for (let attempt = 0; attempt < 16; attempt++) {
                canvas.width = Math.max(1, Math.round(image.width * scale));
                canvas.height = Math.max(1, Math.round(image.height * scale));
                const context = canvas.getContext("2d");
                if (!context) throw new Error("Tidak dapat mengompres JPG untuk QR.");
                context.imageSmoothingQuality = "high";
                context.drawImage(image, 0, 0, canvas.width, canvas.height);

                const compressed = await new Promise((resolve, reject) => {
                    canvas.toBlob(
                        result => result
                            ? resolve(result)
                            : reject(new Error("Gagal mengompres JPG untuk QR.")),
                        "image/jpeg",
                        quality
                    );
                });

                if (compressed.size <= MAX_BYTES) return compressed;

                if (quality > 0.52) {
                    quality = Math.max(0.52, quality - 0.1);
                } else {
                    scale *= 0.8;
                    quality = 0.82;
                }
            }
        } finally {
            URL.revokeObjectURL(imageUrl);
        }

        throw new Error("JPG masih terlalu besar setelah dikompres.");
    }

    async function compressForQr(blob) {
        if (blob.size <= MAX_BYTES) return blob;

        setStatus("File besar, sedang mengompres otomatis...");

        if (blob.type === "image/jpeg") {
            return await compressJpegBlob(blob);
        }

        if (blob.type === "image/gif") {
            for (const maxDimension of [720, 480, 360]) {
                const compressed = dataUrlToBlob(
                    await createGifFromPhotos(maxDimension)
                );
                if (compressed.size <= MAX_BYTES) return compressed;
            }
        } else if (blob.type.startsWith("video/")) {
            const compressed = await createFramedLivePhoto(1_000_000);
            if (compressed.blob.size <= MAX_BYTES) return compressed.blob;
        }

        throw new Error(
            "File masih lebih dari 6 MB setelah kompresi otomatis. Coba kurangi jumlah foto atau durasi timer."
        );
    }


    /* ---------- SYNC BUTTON STATE ---------- */

    function syncQrButton() {
        const hasPhotos = photos.length > 0;

        qrButton.style.display = hasPhotos
            ? getComputedStyle(downloadSelected).display
            : "none";

        if (hasPhotos) {
            matchDownloadShape();
        }

        qrButton.disabled =
            !hasPhotos ||
            exporting ||
            captureBtn.disabled;
    }

    [
        "setResultFormat",
        "clearResultMedia",
        "updateFormatAvailability",
        "setControlsLocked"
    ].forEach(name => {
        const original = window[name];

        if (typeof original !== "function") return;

        window[name] = function (...args) {
            const result = original.apply(this, args);

            syncQrButton();

            setTimeout(syncQrButton, 0);

            return result;
        };
    });


    /* ---------- QR DOWNLOAD CLICK ---------- */

    qrButton.addEventListener("click", async () => {

        if (exporting || !photos.length) return;

        exporting = true;

        qrButton.disabled = true;
        downloadSelected.disabled = true;
        captureBtn.disabled = true;
        layoutBtn.disabled = true;
        resetBtn.disabled = true;

        formatButtons.forEach(button => {
            button.disabled = true;
        });

        openDialog("Preparing your lovely moments...");

        try {

            // Export hasil photobooth
            let blob = await buildExport();

            if (!dialog.open) return;

            blob = await compressForQr(blob);
            if (!dialog.open) return;

            // Upload ke server
            setStatus("Sending your memories to the cloud...");

            const response = await fetch("/api/upload", {
                method: "POST",
                headers: {
                    "Content-Type": blob.type.split(";")[0]
                },
                body: blob
            });

            if (!response.ok) {
                let reason = "";

                try {
                    reason = (await response.json()).error || "";
                } catch (_) {
                    // Abaikan jika response bukan JSON
                }

                throw new Error(
                    reason || `Upload failed (HTTP ${response.status}).`
                );
            }

            const data = await response.json();

            if (!dialog.open) return;

            // Generate QR Code
            renderQr(data.url);

            setStatus(
                "All yours! Scan the QR and save your memories ♡"
            );

        } catch (error) {

            console.error("QR download failed:", error);

            qrBox.style.display = "none";

            setStatus(
                error.message ||
                "Oops! Something went wrong. Let's try again!",
                true
            );

        } finally {

            exporting = false;

            captureBtn.disabled = false;
            layoutBtn.disabled = false;
            resetBtn.disabled = false;

            updateFormatAvailability();
            syncQrButton();
        }
    });


    /* ---------- INITIALIZATION ---------- */

    syncQrButton();

})();
