/* =========================================================
   MOTION PHOTO (.jpg) - Google Motion Photo / Android
   Dimuat SETELAH script.js. Tidak perlu mengubah script.js.
   Struktur file: [JPEG + XMP] + [video MP4 di akhir file]
   ========================================================= */
(function initMotionPhoto() {
    "use strict";

    // iOS memakai format Live Photo sendiri (foto + MOV), jadi tombol ini tidak ditampilkan.
    if (typeof isIOS === "function" && isIOS()) return;

    const motionButton = document.createElement("button");
    motionButton.id = "downloadMotion";
    motionButton.type = "button";
    motionButton.className = "btn download-button";
    motionButton.style.display = "none";
    motionButton.disabled = true;
    motionButton.innerHTML =
        '<svg class="download-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
        '<path d="M12 3v12m0 0 5-5m-5 5-5-5M5 16v4h14v-4"></path></svg>' +
        '<span>Download Motion Photo (.jpg)</span>';
    downloadSelected.insertAdjacentElement("afterend", motionButton);

    let exporting = false;

    function syncMotionButton() {
        const visible = currentResultFormat === "live" && livePhotoClips.length > 0;
        motionButton.style.display = visible ? "" : "none";
        motionButton.disabled = !visible || exporting || captureBtn.disabled;
    }

    // Sambungkan ke fungsi milik script.js tanpa mengubah file aslinya
    ["setResultFormat", "clearResultMedia", "updateFormatAvailability", "setControlsLocked"].forEach(name => {
        const original = window[name];
        if (typeof original !== "function") return;
        window[name] = function (...args) {
            const result = original.apply(this, args);
            syncMotionButton();
            return result;
        };
    });

    /* ---------- Gabungkan JPEG + XMP + MP4 ---------- */
    async function buildMotionPhoto(jpegBlob, videoBlob) {
        const jpeg = new Uint8Array(await jpegBlob.arrayBuffer());
        if (jpeg[0] !== 0xFF || jpeg[1] !== 0xD8) {
            throw new Error("Hasil JPEG tidak valid.");
        }

        const videoLength = videoBlob.size;
        const xmp =
            '<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>' +
            '<x:xmpmeta xmlns:x="adobe:ns:meta/" x:xmptk="Adobe XMP Core 5.1.0-jc003">' +
            '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">' +
            '<rdf:Description rdf:about="" ' +
            'xmlns:GCamera="http://ns.google.com/photos/1.0/camera/" ' +
            'xmlns:Container="http://ns.google.com/photos/1.0/container/" ' +
            'xmlns:Item="http://ns.google.com/photos/1.0/container/item/" ' +
            'GCamera:MotionPhoto="1" ' +
            'GCamera:MotionPhotoVersion="1" ' +
            'GCamera:MotionPhotoPresentationTimestampUs="0" ' +
            'GCamera:MicroVideo="1" ' +
            'GCamera:MicroVideoVersion="1" ' +
            `GCamera:MicroVideoOffset="${videoLength}" ` +
            'GCamera:MicroVideoPresentationTimestampUs="0">' +
            '<Container:Directory><rdf:Seq>' +
            '<rdf:li rdf:parseType="Resource"><Container:Item ' +
            'Item:Mime="image/jpeg" Item:Semantic="Primary" Item:Length="0" Item:Padding="0"/></rdf:li>' +
            '<rdf:li rdf:parseType="Resource"><Container:Item ' +
            `Item:Mime="video/mp4" Item:Semantic="MotionPhoto" Item:Length="${videoLength}" Item:Padding="0"/></rdf:li>` +
            '</rdf:Seq></Container:Directory>' +
            '</rdf:Description></rdf:RDF></x:xmpmeta>' +
            '<?xpacket end="w"?>';

        const encoder = new TextEncoder();
        const namespace = encoder.encode("http://ns.adobe.com/xap/1.0/\u0000");
        const xmpBytes = encoder.encode(xmp);
        const segmentLength = 2 + namespace.length + xmpBytes.length;
        if (segmentLength > 0xFFFF) throw new Error("Metadata XMP terlalu besar.");

        const segment = new Uint8Array(2 + segmentLength);
        segment[0] = 0xFF;
        segment[1] = 0xE1; // APP1
        segment[2] = segmentLength >> 8;
        segment[3] = segmentLength & 0xFF;
        segment.set(namespace, 4);
        segment.set(xmpBytes, 4 + namespace.length);

        // Sisipkan setelah SOI (dan setelah APP0/JFIF kalau ada)
        let insertAt = 2;
        if (jpeg[2] === 0xFF && jpeg[3] === 0xE0) {
            insertAt = 4 + ((jpeg[4] << 8) | jpeg[5]);
        }

        return new Blob(
            [jpeg.subarray(0, insertAt), segment, jpeg.subarray(insertAt), videoBlob],
            { type: "image/jpeg" }
        );
    }

    /* ---------- Download ---------- */
    motionButton.addEventListener("click", async () => {
        if (exporting || !photos.length || currentResultFormat !== "live" || !livePhotoClips.length) return;

        exporting = true;
        const sessionId = captureSessionId;
        downloadSelected.disabled = true;
        motionButton.disabled = true;
        captureBtn.disabled = true;
        layoutBtn.disabled = true;
        resetBtn.disabled = true;
        formatButtons.forEach(button => { button.disabled = true; });

        try {
            statusText.innerText = "Menyiapkan Motion Photo...";

            // 1) Video ber-frame (preview Live Photo sedang tampil)
            const clip = await createFramedLivePhoto();
            if (clip.extension !== "mp4") {
                throw new Error(
                    "Browser ini merekam video WebM. Motion Photo butuh MP4 (H.264). " +
                    "Coba Chrome Android versi terbaru."
                );
            }

            // 2) Gambar strip JPEG (createStrip butuh strip foto tampil sebentar)
            photoPreview.hidden = false;
            livePhotoStrip.hidden = true;
            let stripCanvas;
            try {
                stripCanvas = await createStrip();
            } finally {
                photoPreview.hidden = true;
                livePhotoStrip.hidden = false;
            }

            const jpegBlob = await new Promise((resolve, reject) => {
                stripCanvas.toBlob(
                    blob => blob ? resolve(blob) : reject(new Error("Gagal membuat JPEG.")),
                    "image/jpeg",
                    0.92
                );
            });

            // 3) Gabungkan lalu unduh
            const motionBlob = await buildMotionPhoto(jpegBlob, clip.blob);
            if (sessionId !== captureSessionId) return;
            downloadBlob(motionBlob, `wednbooth_motion_${Date.now()}.jpg`);
            statusText.innerText = "Motion Photo siap! Buka lewat Google Photos / Galeri.";
        } catch (error) {
            console.error("Motion photo export failed:", error);
            alert(`Download gagal: ${error.message}`);
            statusText.innerText = "Download failed";
        } finally {
            exporting = false;
            captureBtn.disabled = false;
            layoutBtn.disabled = false;
            resetBtn.disabled = false;
            updateFormatAvailability();
            syncMotionButton();
        }
    });

    syncMotionButton();
})();