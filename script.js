const userAgentData = navigator.userAgentData;
const isPhoneDevice = userAgentData && typeof userAgentData.mobile === "boolean"
    ? userAgentData.mobile
    : /iPhone|iPod|Android.*Mobile|Windows Phone/i.test(navigator.userAgent);
document.documentElement.classList.toggle("phone-device", isPhoneDevice);

const video = document.getElementById("video");
const cameraBox = document.querySelector(".camera-box");
const strip = document.getElementById("strip");
const countdownEl = document.getElementById("countdown");
const countdownRingEl = countdownEl.querySelector(".countdown-ring");
const countdownNumberEl = countdownEl.querySelector(".countdown-number");
const captureBtn = document.getElementById("captureBtn");
const statusText = document.getElementById("status");

const layoutBtn = document.getElementById("layoutBtn");
const filterBtn = document.getElementById("filterBtn");
const timerBtn = document.getElementById("timerBtn");
const frameBtn = document.getElementById("frameBtn");
const headEffectCanvas = document.getElementById("headEffectCanvas");
const retroPreviewCanvas = document.getElementById("retroPreviewCanvas");
const retroPreviewMirrorCanvas = document.createElement("canvas");
const headEffectBtn = document.getElementById("headEffectBtn");
const printAnimationViewport = document.getElementById("printAnimationViewport");

const downloadSelected = document.getElementById("downloadSelected");
const downloadLabel = document.getElementById("downloadLabel");
const formatButtons = Array.from(document.querySelectorAll(".format-option"));
const resultPlaceholder = document.getElementById("resultPlaceholder");
const photoPreview = document.getElementById("photoPreview");
const livePhotoStrip = document.getElementById("livePhotoStrip");
const livePhotoVideos = document.getElementById("livePhotoVideos");
const gifPreviewContainer = document.getElementById("gifPreviewContainer");
const gifPreview = document.getElementById("gifPreview");
const gifFramePreview = document.getElementById("gifFramePreview");
const gifFrameToolbar = document.getElementById("gifFrameToolbar");
const gifFrameButtons = Array.from(document.querySelectorAll(".gif-frame-option"));
const resetBtn = document.getElementById("reset");

const customColorSwatch = document.getElementById("customColorSwatch");
const customColorPanel = document.getElementById("customColorPanel");
const hueSlider = document.getElementById("hueSlider");
const lightSlider = document.getElementById("lightSlider");

const cropMask = document.getElementById("cropMask");
const cropGuide = document.getElementById("cropGuide");

const photosContainer = document.getElementById("photosContainer");
const faqPanel = document.getElementById("faqPanel");
const helpMenu = document.getElementById("helpMenu");
const faqView = document.getElementById("faqView");
const requestFrameView = document.getElementById("requestFrameView");
const requestFrameForm = document.getElementById("requestFrameForm");
const formSubmitStatus = document.getElementById("formSubmitStatus");
const requestTopic = document.getElementById("requestTopic");
const topicSelectButton = document.getElementById("topicSelectButton");
const topicSelectLabel = document.getElementById("topicSelectLabel");
const topicOptions = document.getElementById("topicOptions");

function closeTopicOptions() {
    topicOptions.hidden = true;
    topicSelectButton.setAttribute("aria-expanded", "false");
}

topicSelectButton.addEventListener("click", () => {
    const isOpening = topicOptions.hidden;
    topicOptions.hidden = !isOpening;
    topicSelectButton.setAttribute("aria-expanded", String(isOpening));

    if (isOpening) {
        topicOptions.querySelector("[role='option']").focus();
    }
});

topicOptions.querySelectorAll("[role='option']").forEach(option => {
    option.addEventListener("click", () => {
        requestTopic.value = option.dataset.topic;
        topicSelectLabel.textContent = option.dataset.topic;
        topicOptions.querySelectorAll("[role='option']").forEach(item => {
            item.setAttribute("aria-selected", String(item === option));
        });
        closeTopicOptions();
        topicSelectButton.focus();
    });
});

topicSelectButton.addEventListener("keydown", event => {
    if (event.key === "ArrowDown") {
        event.preventDefault();
        topicOptions.hidden = false;
        topicSelectButton.setAttribute("aria-expanded", "true");
        topicOptions.querySelector("[role='option']").focus();
    }
});

topicOptions.addEventListener("keydown", event => {
    const options = Array.from(topicOptions.querySelectorAll("[role='option']"));
    const index = options.indexOf(document.activeElement);

    if (event.key === "Escape") {
        closeTopicOptions();
        topicSelectButton.focus();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const direction = event.key === "ArrowDown" ? 1 : -1;
        options[(index + direction + options.length) % options.length].focus();
    }
});

document.addEventListener("click", event => {
    if (!event.target.closest(".topic-select")) closeTopicOptions();
});

document.querySelectorAll("[data-help-view]").forEach(button => {
    button.addEventListener("click", () => {
        const showFaq = button.dataset.helpView === "faq";
        helpMenu.hidden = true;
        faqView.hidden = !showFaq;
        requestFrameView.hidden = showFaq;
        faqPanel.classList.remove("is-menu");
    });
});

document.querySelectorAll(".help-back").forEach(button => {
    button.addEventListener("click", () => {
        faqView.hidden = true;
        requestFrameView.hidden = true;
        helpMenu.hidden = false;
        faqPanel.classList.add("is-menu");
    });
});

faqPanel.addEventListener("toggle", event => {
    if (event.newState === "open") return;
    faqView.hidden = true;
    requestFrameView.hidden = true;
    helpMenu.hidden = false;
    faqPanel.classList.add("is-menu");
    closeTopicOptions();
});

requestFrameForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (!requestFrameForm.reportValidity()) return;

    const submitButton = requestFrameForm.querySelector("[type='submit']");
    const formData = new FormData(requestFrameForm);
    const encodedData = new URLSearchParams(formData);
    submitButton.disabled = true;
    formSubmitStatus.textContent = "Mengirim permintaan...";
    formSubmitStatus.classList.remove("is-error");

    try {
        if (location.hostname === "localhost" || location.hostname === "127.0.0.1") {
            throw new Error("Netlify Forms hanya menerima formulir dari situs yang sudah di-deploy.");
        }

        const response = await fetch("/", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: encodedData.toString()
        });

        if (!response.ok) {
            throw new Error(`Server menolak pengiriman (HTTP ${response.status}).`);
        }

        requestFrameForm.reset();
        requestTopic.value = "Frame Request";
        topicSelectLabel.textContent = "Frame Request";
        topicOptions.querySelectorAll("[role='option']").forEach(option => {
            option.setAttribute("aria-selected", String(option.dataset.topic === "Frame Request"));
        });
        formSubmitStatus.textContent = "Permintaan berhasil dikirim. Terima kasih!";
    } catch (error) {
        console.error("Gagal mengirim permintaan:", error);
        formSubmitStatus.textContent = "Permintaan belum terkirim. Coba lagi beberapa saat.";
        formSubmitStatus.classList.add("is-error");
    } finally {
        submitButton.disabled = false;
    }
});

let currentFrameColor = "#ffffff";
let currentFramePattern = null;

/* =========================================================
   LAYOUTS
   ratio       : lebar / tinggi tiap foto (juga bentuk jendela crop)
   cols        : jumlah kolom grid di strip
   stripWidth  : lebar strip di panel kanan (px)
   radius      : sudut foto (0 = kotak)
   ========================================================= */
const LAYOUTS = {
    // ===== layout lama =====
    1: { label: "1 Foto", count: 1, ratio: 16 / 9, cols: 1, stripWidth: 180, radius: 8 },
    2: { label: "2 Foto", count: 2, ratio: 16 / 9, cols: 1, stripWidth: 180, radius: 8 },
    3: { label: "3 Foto", count: 3, ratio: 16 / 9, cols: 1, stripWidth: 180, radius: 8 },
    4: { label: "4 Foto", count: 4, ratio: 16 / 9, cols: 1, stripWidth: 180, radius: 8 },
    6: { label: "6 Foto", count: 6, ratio: 16 / 9, cols: 2, stripWidth: 220, radius: 8 },

    // ===== 2 foto =====
    "2v-sq": { label: "2 Foto Square",    count: 2, ratio: 4 / 3, cols: 1, stripWidth: 190, radius: 0 },
    "2v-rd": { label: "2 Foto Rounded",   count: 2, ratio: 4 / 3, cols: 1, stripWidth: 190, radius: 8 },
    "2h":    { label: "2 Foto Wide",      count: 2, ratio: 4 / 3, cols: 2, stripWidth: 280, radius: 8 },

    // ===== 3 foto =====
    "3v-sq": { label: "3 Foto Square",    count: 3, ratio: 4 / 3, cols: 1, stripWidth: 190, radius: 0 },
    "3v-rd": { label: "3 Foto Rounded",   count: 3, ratio: 4 / 3, cols: 1, stripWidth: 190, radius: 8 },
    "3p":    { label: "3 Foto Portrait",  count: 3, ratio: 6 / 7, cols: 1, stripWidth: 160, radius: 8 },
    "3h":    { label: "3 Foto Landscape", count: 3, ratio: 6 / 5, cols: 3, stripWidth: 320, radius: 8 },

    // ===== 4 foto =====
    "4v-sq": { label: "4 Foto Square",    count: 4, ratio: 4 / 3, cols: 1, stripWidth: 180, radius: 0 },
    "4v-rd": { label: "4 Foto Rounded",   count: 4, ratio: 4 / 3, cols: 1, stripWidth: 180, radius: 8 },

    // ===== 6 foto =====
    "6-sq":  { label: "6 Foto Square",    count: 6, ratio: 4 / 3, cols: 2, stripWidth: 240, radius: 0 },
    "6-rd":  { label: "6 Foto Rounded",   count: 6, ratio: 4 / 3, cols: 2, stripWidth: 240, radius: 8 }
};

let currentLayout = LAYOUTS[1];

let timer = 0;
let currentFilter = "none";
let currentHeadEffect = "none";
let photos = [];
let photoCount = 0;
let currentResultFormat = "photo";
let livePhotoClips = [];
let livePhotoPlaybackToken = 0;
let livePhotoSyncFrame = null;
let gifDataUrl = null;
let selectedGifFrame = "none";
let cachedGifFrame = null;
let cachedFramedGifDataUrl = null;
let livePhotoRecorder = null;
let livePhotoStopTimer = null;
let livePhotoDrawFrame = null;
let livePhotoUsesRetroPreviewCanvas = false;
let retroPreviewFrame = null;
let captureSessionId = 0;
let activePrintAnimation = null;
let activePrintCanvas = null;
let printAnimationToken = 0;

let cameraStream = null;
let faceLandmarker = null;
let faceLandmarkerPromise = null;
let faceEffectAssetsPromise = null;
let faceEffectAssets = null;
let faceEffectFrame = null;
let faceEffectLoading = false;
let smoothedFaces = [];
let lastDetectionTime = -1;
let lastVideoTime = -1;
let faceEffectLastFrame = 0;
let faceEffectSize = { width: 0, height: 0, pixelRatio: 1 };
const faceEffectContext = headEffectCanvas.getContext("2d");

let soundContext = null;
let audioContextWarningShown = false;

function getSoundContext() {
    if (soundContext) {
        if (soundContext.state === "suspended") {
            soundContext.resume().catch(error => {
                console.warn("Audio playback could not start:", error);
            });
        }
        return soundContext;
    }

    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
        if (!audioContextWarningShown) {
            console.warn("Web Audio is unavailable; countdown and print sounds are disabled.");
            audioContextWarningShown = true;
        }
        return null;
    }

    soundContext = new AudioContextConstructor();
    soundContext.resume().catch(error => {
        console.warn("Audio playback could not start:", error);
    });
    return soundContext;
}

function playTone(frequency, duration, volume = 0.12) {
    const context = getSoundContext();
    if (!context) return;

    const startTime = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(startTime);
    oscillator.stop(startTime + duration);
}

function playShutterSound() {
    const context = getSoundContext();
    if (!context) return;

    const startTime = context.currentTime;
    const duration = 0.14;
    const noiseBuffer = context.createBuffer(
        1,
        Math.ceil(context.sampleRate * duration),
        context.sampleRate
    );
    const noiseData = noiseBuffer.getChannelData(0);
    for (let index = 0; index < noiseData.length; index++) {
        noiseData[index] = Math.random() * 2 - 1;
    }

    const noise = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const noiseGain = context.createGain();
    noise.buffer = noiseBuffer;
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1900, startTime);
    noiseGain.gain.setValueAtTime(0.0001, startTime);
    noiseGain.gain.exponentialRampToValueAtTime(0.16, startTime + 0.003);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(context.destination);
    noise.start(startTime);
    noise.stop(startTime + duration);

    const thump = context.createOscillator();
    const thumpGain = context.createGain();
    thump.type = "sine";
    thump.frequency.setValueAtTime(150, startTime);
    thump.frequency.exponentialRampToValueAtTime(55, startTime + 0.08);
    thumpGain.gain.setValueAtTime(0.0001, startTime);
    thumpGain.gain.exponentialRampToValueAtTime(0.12, startTime + 0.003);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.09);
    thump.connect(thumpGain);
    thumpGain.connect(context.destination);
    thump.start(startTime);
    thump.stop(startTime + 0.09);
}

function isIOS() {

    return (
        /iP(hone|od|ad)/.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
    );

}

function isAndroid() {

    return /Android/.test(navigator.userAgent);

}

const isSecureOrigin =
    window.isSecureContext ||
    location.hostname === "localhost" ||
    location.hostname === "127.0.0.1";



const filterCSSMap = {
    none: "none",
    bw: "grayscale(100%)",
    sepia: "sepia(100%)",
    bright: "brightness(150%)",
    contrast: "contrast(120%)",
    vintage: "sepia(50%) brightness(105%) contrast(110%)",
    retro: "brightness(116%) contrast(82%) saturate(90%) sepia(25%) hue-rotate(350deg) blur(0.35px)",
    soft: "blur(2px) brightness(130%)",
    noise: "none"
};

function supportsCanvasFilter() {

    try {

        const c = document.createElement("canvas");

        c.width = 2;
        c.height = 2;

        const cx = c.getContext("2d");

        cx.filter = "grayscale(1)";

        cx.fillStyle = "rgb(255,0,0)";

        cx.fillRect(0, 0, 2, 2);

        const d = cx.getImageData(0, 0, 1, 1).data;

        return d[0] < 200;

    } catch (e) {

        return false;

    }

}

const CANVAS_FILTER_SUPPORTED = supportsCanvasFilter();



function clampChannel(v) {

    return v < 0 ? 0 : (v > 255 ? 255 : v);

}

function applyNoiseTexture(ctx, width, height) {
    const textureSize = 128;
    const noiseCanvas = document.createElement("canvas");
    noiseCanvas.width = textureSize;
    noiseCanvas.height = textureSize;

    const noiseContext = noiseCanvas.getContext("2d");
    if (!noiseContext) throw new Error("Tidak dapat membuat tekstur noise.");

    const noise = noiseContext.createImageData(textureSize, textureSize);
    for (let index = 0; index < noise.data.length; index += 4) {
        const value = Math.floor(Math.random() * 256);
        noise.data[index] = value;
        noise.data[index + 1] = value;
        noise.data[index + 2] = value;
        noise.data[index + 3] = 255;
    }
    noiseContext.putImageData(noise, 0, 0);

    const pattern = ctx.createPattern(noiseCanvas, "repeat");
    if (!pattern) throw new Error("Tidak dapat menerapkan tekstur noise.");

    ctx.save();
    ctx.globalCompositeOperation = "soft-light";
    ctx.globalAlpha = 0.46;
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
}


function applyManualFilter(ctx, width, height, key) {

    if (key === "none" || key === "noise") return;

    const imgData = ctx.getImageData(0, 0, width, height);

    const d = imgData.data;

    for (let i = 0; i < d.length; i += 4) {

        let r = d[i];
        let g = d[i + 1];
        let b = d[i + 2];

        if (key === "bw" || key === "vintage") {

            const gray = 0.2126 * r + 0.7152 * g + 0.0722 * b;

            const amt = (key === "vintage") ? 0.5 : 1;

            r += (gray - r) * amt;
            g += (gray - g) * amt;
            b += (gray - b) * amt;

        }

        if (key === "sepia" || key === "vintage") {

            const tr = 0.393 * r + 0.769 * g + 0.189 * b;
            const tg = 0.349 * r + 0.686 * g + 0.168 * b;
            const tb = 0.272 * r + 0.534 * g + 0.131 * b;

            const amt = (key === "vintage") ? 0.5 : 1;

            r += (tr - r) * amt;
            g += (tg - g) * amt;
            b += (tb - b) * amt;

        }

        if (key === "bright") {

            r *= 1.5;
            g *= 1.5;
            b *= 1.5;

        }

        if (key === "vintage") {

            r *= 1.05;
            g *= 1.05;
            b *= 1.05;

        }

        if (key === "soft") {

            r *= 1.3;
            g *= 1.3;
            b *= 1.3;

        }

        if (key === "contrast" || key === "vintage") {

            const factor = (key === "vintage") ? 1.10 : 1.20;

            r = (r - 128) * factor + 128;
            g = (g - 128) * factor + 128;
            b = (b - 128) * factor + 128;

        }

        d[i] = clampChannel(r);
        d[i + 1] = clampChannel(g);
        d[i + 2] = clampChannel(b);

    }

    ctx.putImageData(imgData, 0, 0);

    if (key === "soft") {

        boxBlur(ctx, width, height, 2);

    }

}

function applyRetroMagentaFilter(ctx, canvas, image) {
    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;

    canvas.width = width;
    canvas.height = height;
    ctx.filter = "blur(0.8px)";
    ctx.drawImage(image, 0, 0, width, height);
    ctx.filter = "none";

    const imageData = ctx.getImageData(0, 0, width, height);
    const pixels = imageData.data;
    const clamp = value => Math.max(0, Math.min(255, value));
    const clamp01 = value => Math.max(0, Math.min(1, value));
    const exposure = 1.16;
    const contrast = 0.82;
    const saturation = 0.9;
    const highlightReduction = 20;
    const shadowLift = 25;
    const blackLift = 15;

    for (let i = 0; i < pixels.length; i += 4) {
        let r = pixels[i];
        let g = pixels[i + 1];
        let b = pixels[i + 2];

        r *= exposure;
        g *= exposure;
        b *= exposure;

        r = (r - 128) * contrast + 128;
        g = (g - 128) * contrast + 128;
        b = (b - 128) * contrast + 128;

        const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
        const highlight = clamp01((luminance - 128) / 127);
        const shadow = clamp01((128 - luminance) / 128);
        const blacks = clamp01((64 - luminance) / 64);
        r -= highlightReduction * highlight;
        g -= highlightReduction * highlight;
        b -= highlightReduction * highlight;
        r += shadowLift * shadow + blackLift * blacks;
        g += shadowLift * shadow + blackLift * blacks;
        b += shadowLift * shadow + blackLift * blacks;

        const gray = 0.299 * r + 0.587 * g + 0.114 * b;
        r = gray + (r - gray) * saturation;
        g = gray + (g - gray) * saturation;
        b = gray + (b - gray) * saturation;

        r += 16;
        g -= 3;
        b -= 8;

        const noise = (Math.random() - 0.5) * 16;
        r += noise;
        g += noise;
        b += noise;

        pixels[i] = clamp(r);
        pixels[i + 1] = clamp(g);
        pixels[i + 2] = clamp(b);
        pixels[i + 3] = 255;
    }

    ctx.putImageData(imageData, 0, 0);

    const centerX = width / 2;
    const centerY = height / 2;
    const outerRadius = Math.hypot(centerX, centerY);
    const vignette = ctx.createRadialGradient(
        centerX,
        centerY,
        outerRadius * 0.35,
        centerX,
        centerY,
        outerRadius
    );
    vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
    vignette.addColorStop(1, "rgba(0, 0, 0, 0.15)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);
}


function boxBlur(ctx, width, height, radius) {

    const src = ctx.getImageData(0, 0, width, height);

    const out = ctx.createImageData(width, height);

    const sd = src.data;
    const od = out.data;

    for (let y = 0; y < height; y++) {

        for (let x = 0; x < width; x++) {

            let r = 0, g = 0, b = 0, a = 0, count = 0;

            for (let dy = -radius; dy <= radius; dy++) {

                for (let dx = -radius; dx <= radius; dx++) {

                    const nx = x + dx;
                    const ny = y + dy;

                    if (nx >= 0 && nx < width && ny >= 0 && ny < height) {

                        const idx = (ny * width + nx) * 4;

                        r += sd[idx];
                        g += sd[idx + 1];
                        b += sd[idx + 2];
                        a += sd[idx + 3];

                        count++;

                    }

                }

            }

            const oi = (y * width + x) * 4;

            od[oi] = r / count;
            od[oi + 1] = g / count;
            od[oi + 2] = b / count;
            od[oi + 3] = a / count;

        }

    }

    ctx.putImageData(out, 0, 0);

}

// (Homepage dipindah ke index.html. Aplikasi ini langsung aktif.)


async function startCamera() {

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {

        statusText.innerText = "Browser tidak mendukung kamera";

        alert(
            "Browser ini tidak mendukung akses kamera (getUserMedia). " +
            "Coba pakai Chrome/Edge/Safari versi terbaru."
        );

        return;

    }

    if (!isSecureOrigin) {

        statusText.innerText = "Perlu HTTPS untuk kamera";

        alert(
            "Kamera hanya bisa diakses lewat HTTPS (atau localhost). " +
            "Buka wednbOOth lewat alamat https:// supaya kamera bisa aktif " +
            "di iOS, Android, maupun Windows."
        );

        return;

    }

    try {
                if (cameraStream) {
            cameraStream.getTracks().forEach(track => track.stop());
        }
        const preferredConstraints = {
            video: {
                facingMode: "user",
                width: { ideal: 1280 },
                height: { ideal: 720 }
            },
            audio: false
        };

        try {

            cameraStream =
                await navigator.mediaDevices.getUserMedia(preferredConstraints);

        } catch (constraintError) {

            console.warn(
                "Constraint kamera lanjutan ditolak, pakai fallback:",
                constraintError
            );

            cameraStream =
                await navigator.mediaDevices.getUserMedia({
                    video: true,
                    audio: false
                });

        }

        video.srcObject = cameraStream;

        video.onloadedmetadata = () => {
            video.play().then(() => {
                updateCropGuide();
                if (currentHeadEffect !== "none") startFaceEffectLoop();
            }).catch(error => {
                console.error("Camera playback error:", error);
                statusText.innerText = "Kamera tidak dapat diputar";
            });
        };

        statusText.innerText = "Camera ready";

    } catch (error) {

        console.error("Camera error:", error);

        let msg =
            "Kamera tidak dapat diakses. Pastikan kamu sudah memberikan " +
            "izin kamera pada browser.";

        if (error && error.name === "NotAllowedError") {

            msg =
                "Izin kamera ditolak. Aktifkan izin kamera untuk browser " +
                "ini lewat pengaturan situs, lalu muat ulang halaman.";

        } else if (error && error.name === "NotFoundError") {

            msg = "Tidak ada kamera yang terdeteksi di perangkat ini.";

        } else if (error && error.name === "NotReadableError") {

            msg =
                "Kamera sedang dipakai aplikasi lain. Tutup aplikasi " +
                "kamera lain lalu coba lagi.";

        }

        statusText.innerText = "Camera tidak dapat diakses";

        alert(msg);

    }

}


document.addEventListener("click", () => {
    getSoundContext();
}, { once: true });

startCamera();



function updateDropdownClearance() {

    const container = document.querySelector(".container");

    if (!container) return;

    const openMenus = Array.from(document.querySelectorAll(".dropdown"))
        .filter(menu => menu.style.display === "block");
    container.classList.toggle("dropdown-open", openMenus.length > 0);
    container.style.removeProperty("margin-bottom");

    if (!openMenus.length) return;

    const menuBottom = Math.max(...openMenus.map(menu => menu.getBoundingClientRect().bottom));
    const containerBottom = container.getBoundingClientRect().bottom;
    const clearance = Math.max(0, menuBottom - containerBottom + 20);

    if (clearance > 0) {
        container.style.marginBottom = `${clearance}px`;
    }

}


function closeAllDropdowns() {

    document.querySelectorAll(".dropdown").forEach(menu => {
        menu.style.display = "none";
    });

    updateDropdownClearance();

}


function toggleMenu(id) {

    const menu = document.getElementById(id);

    if (!menu) return;

    const isOpen = menu.style.display === "block";

    closeAllDropdowns();

    if (!isOpen) {
        menu.style.display = "block";
        if (id === "headEffectMenu") positionHeadEffectMenu();
    }

    updateDropdownClearance();

}


function positionHeadEffectMenu() {
    const menu = document.getElementById("headEffectMenu");
    if (!menu || menu.style.display !== "block") return;

    menu.style.setProperty("--effect-menu-max-height", "calc(100dvh - 16px)");
    const anchor = menu.parentElement.getBoundingClientRect();
    const spaceAbove = Math.max(0, anchor.top - 8);
    const spaceBelow = Math.max(0, window.innerHeight - anchor.bottom - 8);
    const openAbove = menu.offsetHeight > spaceBelow && spaceAbove > spaceBelow;
    const availableSpace = openAbove ? spaceAbove : spaceBelow;

    menu.classList.toggle("opens-up", openAbove);
    menu.style.setProperty("--effect-menu-max-height", `${Math.max(0, availableSpace)}px`);
}


window.addEventListener("resize", () => {
    updateDropdownClearance();
    positionHeadEffectMenu();
    updateCropGuide();
    fitStripPreview();
});
window.addEventListener("load", fitStripPreview);


window.addEventListener("click", function (e) {

    if (!e.target.closest(".btn-group")) {
        closeAllDropdowns();
    }

});

/* =========================================================
   PREVIEW STRIP: otomatis mengecil agar muat di layar
   ========================================================= */
const STRIP_PAD = 8;            // padding .strip (px, tiap sisi)
const STRIP_GAP = 6;            // jarak antar foto
const STRIP_LOGO_W = 0.60;      // lebar logo relatif lebar konten strip
const STRIP_LOGO_MARGIN = 8;    // margin-top logo
const STRIP_BOTTOM_SPACE = 28;  // tinggi .strip::after
const STRIP_MAX_FIT = 1;         // ukuran normal, tidak pernah dibesarkan
const STRIP_MIN_FIT = 0.8;       // paling kecil 80%
const STRIP_RESERVED_BELOW = 72; // ruang untuk tombol JPG/GIF + jarak

let stripLayout = LAYOUTS[1]; // layout yang dipakai strip saat ini
function fitStripPreview() {
    if (!strip) return;

    // Di HP panel kanan berada di bawah panel kamera: cukup kecilkan sedikit.
    if (window.matchMedia("(max-width: 768px)").matches) {
        strip.style.setProperty("--strip-fit", "1");
        return;
    }

    const { cols, ratio, count } = photos.length ? stripLayout : currentLayout;
    const rows = Math.ceil(count / cols);
    const pad = STRIP_PAD * 2;
    const logo = document.getElementById("logoStrip");
    const logoRatio = logo && logo.naturalWidth
        ? logo.naturalHeight / logo.naturalWidth
        : 0.3;

    // Tinggi strip = k * lebar + c
    const k = rows / (cols * ratio) + STRIP_LOGO_W * logoRatio;
    const c = pad
        - rows * (pad + STRIP_GAP * (cols - 1)) / (cols * ratio)
        + (rows - 1) * STRIP_GAP
        + STRIP_LOGO_MARGIN
        - STRIP_LOGO_W * pad * logoRatio
        + STRIP_BOTTOM_SPACE;

    const top = strip.getBoundingClientRect().top + window.scrollY;
    const available = window.innerHeight - top - STRIP_RESERVED_BELOW;
    const fit = (available - c) / (k * 180);

    strip.style.setProperty(
        "--strip-fit",
        Math.max(STRIP_MIN_FIT, Math.min(STRIP_MAX_FIT, fit)).toFixed(3)
    );
}
/* =========================================================
   LAYOUT + CROP GUIDE
   ========================================================= */
const GUIDE_FILL = 0.92; // jendela crop memenuhi 92% area preview

// Ukuran jendela crop (px, dalam koordinat preview) sesuai rasio layout aktif
function getGuideSize() {
    const W = video.clientWidth || cropMask.clientWidth;
    const H = video.clientHeight || cropMask.clientHeight;
    const ratio = currentLayout.ratio;

    let gh = H * GUIDE_FILL;
    let gw = gh * ratio;

    if (gw > W * GUIDE_FILL) {
        gw = W * GUIDE_FILL;
        gh = gw / ratio;
    }

    return { W, H, gw, gh };
}

function updateCropGuide() {
    if (!cropMask || !cropGuide) return;

    const { gw, gh } = getGuideSize();
    
    cropGuide.style.width = `${gw}px`;
    cropGuide.style.height = `${gh}px`;
}

function setLayout(id) {

    if (!LAYOUTS[id]) return;

    currentLayout = LAYOUTS[id];

    document.getElementById("layoutLabel").innerText = "Layout: " + currentLayout.label;

    updateCropGuide();
    fitStripPreview();

    closeAllDropdowns();

}

setLayout(1);


//filter
function setFilter(val, name) {

    currentFilter = val;

    const cssValue = filterCSSMap[val] || "none";

    video.style.filter = cssValue;
    video.style.webkitFilter = cssValue;
    cameraBox.classList.toggle("noise-active", val === "noise");
    cameraBox.classList.toggle("retro-active", val === "retro");
    if (val === "retro" || livePhotoUsesRetroPreviewCanvas) {
        startRetroPreviewLoop();
    } else {
        stopRetroPreviewLoop();
    }

    filterBtn.innerText = "✦ Filter: " + name;

    closeAllDropdowns();

}

function setHeadEffect(effect, name) {

    if (currentHeadEffect !== effect) resetHeartParticles();
    currentHeadEffect = effect;
    document.getElementById("headEffectLabel").innerText = "Efek: " + name;
    document.querySelectorAll(".head-effect-option").forEach(option => {
        option.setAttribute("aria-pressed", String(option.dataset.effect === effect));
    });

    if (effect === "none") {
        stopFaceEffectLoop();
    } else if (video.srcObject && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        startFaceEffectLoop();
    }

    closeAllDropdowns();

}


function setTimer(val, name) {

    timer = val;

    document.getElementById("timerLabel").innerText = "Timer: " + name;

    closeAllDropdowns();

}




function applyFramePreview() {

    if (!strip) return;

    const previewStrips = [strip, livePhotoStrip].filter(Boolean);

    if (currentFramePattern) {

        previewStrips.forEach(previewStrip => {
            previewStrip.style.backgroundColor = "#ffffff";
            previewStrip.style.backgroundImage = `url("${currentFramePattern}")`;
            previewStrip.style.backgroundRepeat = "no-repeat";
            previewStrip.style.backgroundSize = "cover";
            previewStrip.style.backgroundPosition = "center";
        });

    }

    else {

        previewStrips.forEach(previewStrip => {
            previewStrip.style.backgroundColor = currentFrameColor;
            previewStrip.style.backgroundImage = "none";
        });

    }

}


/*
   Frame warna
*/

function setFrameColor(color, name) {

    currentFrameColor = color;

    currentFramePattern = null;

    applyFramePreview();

    if (frameBtn) {
        document.getElementById("frameLabel").innerText = "Frame: " + name;
    }

    closeAllDropdowns();

}



function hslToHex(h, s, l) {

    s /= 100;
    l /= 100;

    const k = n => (n + h / 30) % 12;

    const a = s * Math.min(l, 1 - l);

    const f = n =>
        l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));

    const toHex = x =>
        Math.round(255 * x).toString(16).padStart(2, "0");

    return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`;

}




function syncCustomSwatch(color) {

    if (customColorSwatch) {
        customColorSwatch.style.background = color;
    }

}




function updateLightSliderGradient() {

    if (!hueSlider || !lightSlider) return;

    const h = hueSlider.value;

    lightSlider.style.background =
        `linear-gradient(to right, #000000, hsl(${h}, 85%, 50%), #ffffff)`;

}



function applyCustomColorFromSliders() {

    if (!hueSlider || !lightSlider) return;

    const h = Number(hueSlider.value);
    const l = Number(lightSlider.value);

    const hex = hslToHex(h, 85, l);

    currentFrameColor = hex;
    currentFramePattern = null;

    syncCustomSwatch(hex);

    updateLightSliderGradient();

    applyFramePreview();

    if (frameBtn) {
        document.getElementById("frameLabel").innerText = "Frame: Custom";
    }

}



function toggleCustomColorPanel(event) {

    if (event) {
        event.stopPropagation();
    }

    if (!customColorPanel) return;

    const isOpen =
        customColorPanel.style.display === "flex";

        customColorPanel.style.display =
        isOpen ? "none" : "flex";

    updateFrameDropdownClearance();

}


if (hueSlider) {

    hueSlider.addEventListener("input", applyCustomColorFromSliders);

    hueSlider.addEventListener("click", e => e.stopPropagation());

    hueSlider.addEventListener("touchstart", e => e.stopPropagation());

}

if (lightSlider) {

    lightSlider.addEventListener("input", applyCustomColorFromSliders);

    lightSlider.addEventListener("click", e => e.stopPropagation());

    lightSlider.addEventListener("touchstart", e => e.stopPropagation());

}

updateLightSliderGradient();



function setFramePattern(pattern, name) {

    currentFramePattern = pattern;

    applyFramePreview();

    if (frameBtn) {
        document.getElementById("frameLabel").innerText = "Frame: " + name;
    }

    closeAllDropdowns();

}

function stopLivePhotoRecorder() {
    if (livePhotoStopTimer) {
        clearTimeout(livePhotoStopTimer);
        livePhotoStopTimer = null;
    }

    if (livePhotoRecorder && livePhotoRecorder.state !== "inactive") {
        try {
            livePhotoRecorder.stop();
        } catch (error) {
            console.warn("Could not stop the live photo recorder:", error);
        }
    }
    if (livePhotoDrawFrame !== null) {
        cancelAnimationFrame(livePhotoDrawFrame);
        livePhotoDrawFrame = null;
    }
}

function clearResultMedia() {
    stopLivePhotoRecorder();
    stopLivePhotoPlayback();

    livePhotoVideos.querySelectorAll("video").forEach(preview => {
        preview.removeAttribute("src");
    });
    gifPreview.removeAttribute("src");
    gifFramePreview.removeAttribute("src");
    livePhotoClips.forEach(clip => URL.revokeObjectURL(clip.url));
    livePhotoClips = [];
    livePhotoVideos.replaceChildren();
    gifDataUrl = null;
    cachedGifFrame = null;
    cachedFramedGifDataUrl = null;
    selectedGifFrame = "none";
    gifFrameToolbar.hidden = true;
    gifFrameToolbar.setAttribute("aria-busy", "false");
    gifFrameButtons.forEach(button => {
        button.disabled = false;
        button.setAttribute("aria-pressed", String(button.dataset.gifFrame === "none"));
    });
    currentResultFormat = "photo";
    photoPreview.hidden = true;
    livePhotoStrip.hidden = true;
    livePhotoStrip.classList.remove("show", "grid-6");
    gifPreviewContainer.hidden = true;
    gifFramePreview.hidden = true;
    resultPlaceholder.hidden = false;
    downloadSelected.disabled = true;
    formatButtons.forEach(button => {
        button.disabled = true;
        button.setAttribute("aria-pressed", String(button.dataset.format === "photo"));
    });
}

function updateFormatAvailability() {
    const hasPhotos = photos.length > 0;
    const hasLivePhotos = livePhotoClips.length === photos.length;
    formatButtons.forEach(button => {
        const format = button.dataset.format;
        button.disabled = !hasPhotos ||
            (format === "live" && !hasLivePhotos) ||
            (format === "gif" && !gifDataUrl);
    });
    downloadSelected.disabled = !hasPhotos;
}

function stopLivePhotoPlayback() {
    livePhotoPlaybackToken += 1;
    if (livePhotoSyncFrame !== null) {
        cancelAnimationFrame(livePhotoSyncFrame);
        livePhotoSyncFrame = null;
    }
    livePhotoVideos.querySelectorAll("video").forEach(preview => preview.pause());
}

function waitForLivePhotoPreviewData(preview) {
    if (preview.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) return Promise.resolve();

    return new Promise((resolve, reject) => {
        const cleanup = () => {
            preview.removeEventListener("loadeddata", handleLoadedData);
            preview.removeEventListener("error", handleError);
        };
        const handleLoadedData = () => {
            cleanup();
            resolve();
        };
        const handleError = () => {
            cleanup();
            reject(new Error("Tidak dapat memuat cuplikan Live Photo."));
        };

        preview.addEventListener("loadeddata", handleLoadedData, { once: true });
        preview.addEventListener("error", handleError, { once: true });
    });
}

async function startLivePhotoPlayback() {
    const previews = Array.from(livePhotoVideos.querySelectorAll("video"));
    if (!previews.length) return;

    stopLivePhotoPlayback();
    const playbackToken = livePhotoPlaybackToken;

    try {
        await Promise.all(previews.map(preview => {
            if (preview.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
                preview.load();
            }
            return waitForLivePhotoPreviewData(preview);
        }));
        if (playbackToken !== livePhotoPlaybackToken || currentResultFormat !== "live") return;

        previews.forEach(preview => {
            preview.currentTime = 0;
        });
        await Promise.all(previews.map(preview => preview.play()));
        if (playbackToken !== livePhotoPlaybackToken || currentResultFormat !== "live") return;

        const master = previews[0];
        const synchronizePlayback = () => {
            if (playbackToken !== livePhotoPlaybackToken || currentResultFormat !== "live") {
                livePhotoSyncFrame = null;
                return;
            }

            previews.slice(1).forEach(preview => {
                if (preview.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
                const duration = preview.duration;
                const targetTime = Number.isFinite(duration) && duration > 0
                    ? master.currentTime % duration
                    : master.currentTime;
                if (Math.abs(preview.currentTime - targetTime) > 0.1) {
                    preview.currentTime = targetTime;
                }
            });
            livePhotoSyncFrame = requestAnimationFrame(synchronizePlayback);
        };
        livePhotoSyncFrame = requestAnimationFrame(synchronizePlayback);
    } catch (error) {
        if (playbackToken !== livePhotoPlaybackToken) return;
        previews.forEach(preview => preview.pause());
        console.warn("Live photo preview playback could not start:", error);
    }
}

function setResultFormat(format) {
    const canShowFormat = format === "photo" ||
        (format === "live" && livePhotoClips.length > 0) ||
        (format === "gif" && gifDataUrl);
    if (!canShowFormat) return;

    currentResultFormat = format;
    resultPlaceholder.hidden = photos.length > 0;
    photoPreview.hidden = format !== "photo";
    livePhotoStrip.hidden = format !== "live";
    gifPreviewContainer.hidden = format !== "gif";
    gifFrameToolbar.hidden = format !== "gif";
    formatButtons.forEach(button => {
        button.setAttribute("aria-pressed", String(button.dataset.format === format));
    });

    if (format === "live") {
        livePhotoStrip.classList.add("show");
        livePhotoStrip.classList.toggle("grid-6", currentLayout.count === 6);
        startLivePhotoPlayback();
        downloadLabel.textContent = "Download Live Photo";
    } else {
        stopLivePhotoPlayback();
        if (format === "gif") {
            renderSelectedGifPreview();
            downloadLabel.textContent = "Download GIF";
        } else {
            downloadLabel.textContent = "Download JPG";
        }
    }
}

function renderSelectedGifPreview() {
    const cachedPreviewGif = selectedGifFrame === cachedGifFrame
        ? cachedFramedGifDataUrl
        : null;
    gifPreview.src = cachedPreviewGif || gifDataUrl;

    const showOverlay = selectedGifFrame !== "none" && !cachedPreviewGif;
    gifFramePreview.hidden = !showOverlay;
    if (showOverlay) {
        gifFramePreview.src = gifFrameTemplates[selectedGifFrame];
    } else {
        gifFramePreview.removeAttribute("src");
    }
}

formatButtons.forEach(button => {
    button.addEventListener("click", () => setResultFormat(button.dataset.format));
});

gifFrameButtons.forEach(button => {
    button.addEventListener("click", () => setGifFrame(button.dataset.gifFrame));
});

function setGifFrame(frame) {
    if (!photos.length || frame === selectedGifFrame) return;
    const option = gifFrameButtons.find(button => button.dataset.gifFrame === frame);
    if (!option) return;

    selectedGifFrame = frame;
    gifFrameButtons.forEach(button => {
        button.setAttribute("aria-pressed", String(button === option));
    });
    renderSelectedGifPreview();
    statusText.innerText = "Preview GIF diperbarui.";
}

function recordLivePhoto(sessionId, durationMs, stopAtDuration = false) {
    if (!window.MediaRecorder || !cameraStream || !video.videoWidth || !video.videoHeight ||
        typeof HTMLCanvasElement.prototype.captureStream !== "function") return null;

    const usesRetroPreviewCanvas = currentFilter === "retro";
    const canvas = usesRetroPreviewCanvas ? retroPreviewCanvas : document.createElement("canvas");
    const mirrorCanvas = usesRetroPreviewCanvas ? retroPreviewMirrorCanvas : document.createElement("canvas");
    if (usesRetroPreviewCanvas) {
        startRetroPreviewLoop();
        renderRetroPreviewFrame();
    } else {
        renderCaptureFrame(canvas, mirrorCanvas);
    }
    const canvasStream = canvas.captureStream(24);

    const mimeType = getSupportedVideoMimeType();

    let recorder;
    try {
        recorder = mimeType
            ? new MediaRecorder(canvasStream, { mimeType })
            : new MediaRecorder(canvasStream);
    } catch (error) {
        canvasStream.getTracks().forEach(track => track.stop());
        console.warn("Live photo recording is unavailable:", error);
        return null;
    }

    return new Promise(resolve => {
        const chunks = [];
        let drawFrame;
        const renderNextFrame = () => {
            if (recorder.state === "inactive" || sessionId !== captureSessionId) return;
            if (!usesRetroPreviewCanvas) renderCaptureFrame(canvas, mirrorCanvas);
            drawFrame = requestAnimationFrame(renderNextFrame);
            livePhotoDrawFrame = drawFrame;
        };
        recorder.ondataavailable = event => {
            if (event.data && event.data.size) chunks.push(event.data);
        };
        recorder.onerror = event => {
            console.error("Live photo recording failed:", event.error || event);
        };
        recorder.onstop = () => {
            if (livePhotoRecorder === recorder) livePhotoRecorder = null;
            if (usesRetroPreviewCanvas) {
                livePhotoUsesRetroPreviewCanvas = false;
                if (currentFilter !== "retro") stopRetroPreviewLoop();
            }
            if (livePhotoStopTimer) {
                clearTimeout(livePhotoStopTimer);
                livePhotoStopTimer = null;
            }
            if (drawFrame !== undefined) cancelAnimationFrame(drawFrame);
            if (livePhotoDrawFrame === drawFrame) livePhotoDrawFrame = null;
            canvasStream.getTracks().forEach(track => track.stop());
            if (sessionId !== captureSessionId || !chunks.length) {
                resolve(null);
                return;
            }

            const blob = new Blob(chunks, {
                type: recorder.mimeType || mimeType || "video/webm"
            });
            if (!blob.size) {
                resolve(null);
                return;
            }

            const clip = {
                blob,
                url: URL.createObjectURL(blob),
                extension: blob.type.includes("mp4") ? "mp4" : "webm",
                durationMs
            };
            const item = document.createElement("div");
            item.className = "live-photo-item";
            const preview = document.createElement("video");
            preview.className = "live-photo-video strip-frame";
            preview.autoplay = false;
            preview.preload = "auto";
            preview.controls = false;
            preview.loop = true;
            preview.muted = true;
            preview.playsInline = true;
            preview.src = clip.url;
            item.appendChild(preview);
            livePhotoVideos.appendChild(item);
            livePhotoClips.push(clip);
            resolve(clip);
        };

        try {
            recorder.start();
            livePhotoRecorder = recorder;
            if (usesRetroPreviewCanvas) {
                livePhotoUsesRetroPreviewCanvas = true;
            } else {
                renderNextFrame();
            }
            livePhotoStopTimer = setTimeout(() => {
                if (recorder.state !== "inactive") recorder.stop();
            }, durationMs + (stopAtDuration ? 0 : 1000));
        } catch (error) {
            canvasStream.getTracks().forEach(track => track.stop());
            if (usesRetroPreviewCanvas) {
                livePhotoUsesRetroPreviewCanvas = false;
                if (currentFilter !== "retro") stopRetroPreviewLoop();
            }
            console.warn("Live photo recording could not start:", error);
            resolve(null);
        }
    });
}

function getSupportedVideoMimeType() {
    const supportedTypes = [
        "video/mp4;codecs=avc1.42E01E",
        "video/mp4",
        "video/webm;codecs=vp9",
        "video/webm;codecs=vp8",
        "video/webm"
    ];
    return supportedTypes.find(type =>
        MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(type)
    ) || "";
}

function getSupportedVideoExtension() {
    const mimeType = getSupportedVideoMimeType();
    return mimeType.includes("mp4") ? "MP4" : "WebM";
}

const gifFrameTemplates = {
    structureple: "giframe/structureple.png",
    crayoon: "giframe/crayoon.png",
    baloon: "giframe/baloon.png",
    retro: "giframe/retro.png",
    bloomy: "giframe/bloomy.png"
};

async function createGifFromPhotos(frame = "none") {
    const photoSources = photos.slice();
    if (!photoSources.length) throw new Error("Belum ada foto untuk membuat GIF.");

    const frameSource = frame === "none" ? null : gifFrameTemplates[frame];
    if (frame !== "none" && !frameSource) {
        throw new Error("Frame GIF yang dipilih tidak tersedia.");
    }
    const frameImage = frameSource ? await loadImage(frameSource) : null;
    const frames = [];
    let firstWidth = 0;
    let firstHeight = 0;

    for (let index = 0; index < photoSources.length; index++) {
        const image = await loadImage(photoSources[index]);
        if (index === 0) {
            firstWidth = image.width;
            firstHeight = image.height;
        }

        const canvas = document.createElement("canvas");
        canvas.width = firstWidth;
        canvas.height = firstHeight;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Tidak dapat menyiapkan frame GIF.");
        context.drawImage(image, 0, 0, firstWidth, firstHeight);
        if (frameImage) context.drawImage(frameImage, 0, 0, firstWidth, firstHeight);
        frames.push(canvas.toDataURL("image/png"));
    }

    return await new Promise((resolve, reject) => {
        gifshot.createGIF({
            images: frames,
            interval: 0.7,
            gifWidth: firstWidth,
            gifHeight: firstHeight
        }, result => {
            if (result.error) {
                reject(new Error(result.errorMsg || "GIF gagal dibuat."));
            } else {
                resolve(result.image);
            }
        });
    });
}

captureBtn.onclick = async () => {

    if (!video.srcObject) {

        alert("Kamera belum aktif.");

        return;

    }

    const sessionId = ++captureSessionId;
    const captureCount = currentLayout.count;
    const selectedTimer = timer;
    clearResultMedia();
    photosContainer.innerHTML = "";

    strip.classList.remove("show");
    clearPrintAnimation();

    photos = [];
    stripLayout = currentLayout;
    strip.appendChild(document.getElementById("logoStrip"));

        setControlsLocked(true);



    applyFramePreview();

    strip.style.setProperty("--cols", currentLayout.cols);
    strip.style.setProperty("--strip-w", `${currentLayout.stripWidth}px`);
    strip.style.setProperty("--radius", `${currentLayout.radius}px`);
    
    fitStripPreview();

    try {
        for (let i = 0; i < captureCount; i++) {
            let livePhotoTask = null;

            if (selectedTimer > 0) {
                livePhotoTask = recordLivePhoto(sessionId, selectedTimer * 1000);
                if (livePhotoTask) {
                    statusText.innerText = `Recording Live Photo ${i + 1}/${captureCount}...`;
                }
                await countdown(selectedTimer);
            }

            if (sessionId !== captureSessionId) return;

            playShutterSound();

            if (!livePhotoTask) await wait(150);

            if (sessionId !== captureSessionId) return;

            capture();
            if (selectedTimer > 0 && livePhotoTask) {
                stopLivePhotoRecorder();
            } else if (selectedTimer === 0) {
                livePhotoTask = recordLivePhoto(sessionId, 3000, true);
                if (livePhotoTask) {
                    statusText.innerText = `Recording Live Photo ${i + 1}/${captureCount}...`;
                }
            }

            photoPreview.hidden = false;
            resultPlaceholder.hidden = true;

            if (!strip.classList.contains("show")) {
                strip.classList.add("show");
            }

            statusText.innerText = selectedTimer === 0 && livePhotoTask
                ? `Merekam Live Photo ${i + 1}/${captureCount}...`
                : `${i + 1}/${captureCount} photo(s) captured`;

            if (i < captureCount - 1) {
                await wait(800);
            }

            if (livePhotoTask) {
                await livePhotoTask;
                if (sessionId !== captureSessionId) return;
            }
        }

        await wait(400);
        if (sessionId !== captureSessionId) return;
        const gifTask = createGifFromPhotos()
            .then(gif => {
                if (sessionId === captureSessionId) {
                    gifDataUrl = gif;
                    cachedGifFrame = null;
                    cachedFramedGifDataUrl = null;
                }
            })
            .catch(error => {
                console.error("GIF preview generation failed:", error);
            });
        try {
            const displayedPhotos = Array.from(photosContainer.querySelectorAll("img"));
            await Promise.all(displayedPhotos.map(image => image.decode()));
            if (sessionId !== captureSessionId) return;
            const finalStripCanvas = await createStrip();
            if (sessionId !== captureSessionId) return;
            const animationCompleted = await animatePrintedStrip(finalStripCanvas);
            if (!animationCompleted) return;
        } catch (error) {
            console.error("Final photo strip printing failed:", error);
            statusText.innerText = "Foto berhasil diambil, tetapi animasi cetak gagal.";
            return;
        }
        await gifTask;
        if (sessionId !== captureSessionId) return;

        updateFormatAvailability();
        setResultFormat("photo");
        statusText.innerText =
            livePhotoClips.length === captureCount
                ? `${captureCount} photo(s) ready!`
                : `${captureCount} photo(s) ready! Video format is unavailable in this browser.`;

    }

    catch (error) {

        console.error(error);

        statusText.innerText =
            "Capture failed";

    }

    finally {

        setControlsLocked(false);

    }

};

function clearPrintAnimation() {
    printAnimationToken++;
    activePrintAnimation?.cancel();
    activePrintAnimation = null;
    activePrintCanvas?.remove();
    activePrintCanvas = null;
    printAnimationViewport.replaceChildren();
    strip.classList.remove("is-printing");
}

async function animatePrintedStrip(sourceCanvas) {
    clearPrintAnimation();
    const animationToken = printAnimationToken;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;

    const outputSlot = document.querySelector(".output-slot");
    if (!outputSlot || !printAnimationViewport) return true;

    const slotRect = outputSlot.getBoundingClientRect();
    const targetRect = strip.getBoundingClientRect();
    if (!slotRect.width || !targetRect.width || !targetRect.height) return true;

    const canvas = document.createElement("canvas");
    canvas.className = "printed-strip-canvas";
    canvas.width = sourceCanvas.width;
    canvas.height = sourceCanvas.height;
    canvas.style.left = `${targetRect.left}px`;
    canvas.style.top = `${targetRect.top}px`;
    canvas.style.width = `${targetRect.width}px`;
    canvas.style.height = `${targetRect.height}px`;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Tidak dapat menyiapkan preview cetak.");
    context.drawImage(sourceCanvas, 0, 0);
    printAnimationViewport.appendChild(canvas);
    activePrintCanvas = canvas;

    const revealHeight = Math.min(14, targetRect.height * 0.06);
    const startTop = slotRect.bottom - revealHeight;
    const translateX = slotRect.left + (slotRect.width - targetRect.width) / 2 - targetRect.left;
    const translateY = startTop - targetRect.top;
    const startTransform = `translate3d(${translateX}px, ${translateY}px, 0)`;
    const startClipPath = "inset(0 0 94% 0 round 8px)";
    canvas.style.transform = startTransform;
    canvas.style.clipPath = startClipPath;
    let animation;
    try {
        strip.classList.add("is-printing");
        await new Promise(resolve => {
            requestAnimationFrame(() => requestAnimationFrame(resolve));
        });
        if (animationToken !== printAnimationToken) return false;

        animation = canvas.animate(
            [
                {
                    offset: 0,
                    transform: startTransform,
                    clipPath: startClipPath,
                    opacity: 0.96
                },
                {
                    offset: 0.14,
                    transform: `translate3d(${translateX}px, ${translateY * 0.9}px, 0)`,
                    clipPath: "inset(0 0 86% 0 round 8px)",
                    opacity: 1
                },
                {
                    offset: 0.82,
                    transform: `translate3d(${translateX}px, ${translateY * 0.12}px, 0)`,
                    clipPath: "inset(0 0 16% 0 round 8px)",
                    opacity: 1
                },
                {
                    offset: 1,
                    transform: "translate3d(0, 0, 0)",
                    clipPath: "inset(0 0 0 0 round 8px)",
                    opacity: 1
                }
            ],
            {
                duration: 1200,
                easing: "cubic-bezier(0.25, 0.1, 0.25, 1)",
                fill: "forwards"
            }
        );
    } catch (error) {
        canvas.remove();
        activePrintCanvas = null;
        strip.classList.remove("is-printing");
        throw error;
    }
    activePrintAnimation = animation;

    try {
        await animation.finished.catch(() => {});
    } finally {
        if (animationToken === printAnimationToken) {
            canvas.remove();
            activePrintCanvas = null;
            activePrintAnimation = null;
            strip.classList.remove("is-printing");
        }
    }
    return animationToken === printAnimationToken;
}


function getCaptureCrop() {
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (!vw || !vh) throw new Error("Video belum siap.");

    const { W, H, gw } = getGuideSize();
    const boxRatio = W / H;
    let visibleWidth;
    let visibleHeight;

    if (vw / vh > boxRatio) {
        visibleHeight = vh;
        visibleWidth = vh * boxRatio;
    } else {
        visibleWidth = vw;
        visibleHeight = vw / boxRatio;
    }

    const sw = visibleWidth * (gw / W);
    const sh = sw / currentLayout.ratio;
    const sx = (vw - sw) / 2;
    const sy = (vh - sh) / 2;

    return { sx, sy, sw, sh };
}

function renderCaptureFrame(
    canvas = document.createElement("canvas"),
    mirrored = document.createElement("canvas")
) {
    const { sx, sy, sw, sh } = getCaptureCrop();
    if (canvas.width !== sw || canvas.height !== sh) {
        canvas.width = sw;
        canvas.height = sh;
    }
    if (mirrored.width !== sw || mirrored.height !== sh) {
        mirrored.width = sw;
        mirrored.height = sh;
    }

    const ctx = canvas.getContext("2d", { willReadFrequently: currentFilter === "retro" });
    const mirrorContext = mirrored.getContext("2d");
    if (!ctx || !mirrorContext) throw new Error("Tidak dapat menyiapkan frame kamera.");

    mirrorContext.save();
    mirrorContext.translate(mirrored.width, 0);
    mirrorContext.scale(-1, 1);
    mirrorContext.drawImage(video, sx, sy, sw, sh, 0, 0, mirrored.width, mirrored.height);
    mirrorContext.restore();

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (currentFilter === "retro") {
        applyRetroMagentaFilter(ctx, canvas, mirrored);
    } else if (CANVAS_FILTER_SUPPORTED) {
        ctx.filter = filterCSSMap[currentFilter] || "none";
        ctx.drawImage(mirrored, 0, 0);
        ctx.filter = "none";
    } else {
        ctx.drawImage(mirrored, 0, 0);
        applyManualFilter(ctx, canvas.width, canvas.height, currentFilter);
    }

    if (currentFilter === "noise") {
        applyNoiseTexture(ctx, canvas.width, canvas.height);
    }
    drawHeadEffect(ctx, canvas.width, canvas.height, { sx, sy, sw, sh });

    return canvas;
}

function renderRetroPreviewFrame() {
    if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !video.videoWidth) return;
    renderCaptureFrame(retroPreviewCanvas, retroPreviewMirrorCanvas);
}

function renderRetroPreview() {
    retroPreviewFrame = null;
    if (currentFilter !== "retro" && !livePhotoUsesRetroPreviewCanvas) return;

    try {
        renderRetroPreviewFrame();
    } catch (error) {
        console.error("Retro camera preview failed:", error);
        statusText.innerText = "Preview Retro gagal diperbarui.";
        cameraBox.classList.remove("retro-active");
        stopRetroPreviewLoop();
        return;
    }

    retroPreviewFrame = requestAnimationFrame(renderRetroPreview);
}

function startRetroPreviewLoop() {
    if (retroPreviewFrame === null) {
        retroPreviewFrame = requestAnimationFrame(renderRetroPreview);
    }
}

function stopRetroPreviewLoop() {
    if (retroPreviewFrame !== null) cancelAnimationFrame(retroPreviewFrame);
    retroPreviewFrame = null;
}

function capture() {
    const finalImage = renderCaptureFrame().toDataURL("image/png");
    photos.push(finalImage);
    const img =
        document.createElement("img");
    img.className = "strip-frame";
    img.src = finalImage;
    photosContainer.appendChild(img);
}

const FACE_LANDMARKER_MODULE_URL =
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/vision_bundle.mjs";
const FACE_LANDMARKER_WASM_URL =
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm";
const FACE_LANDMARKER_MODEL_URL =
    "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const HEART_SPRITE_URL = "assets/ar-love-hearts.svg";
const PUPPY_SPRITE_URL = "assets/ar-puppy.png";
const DOGGY_SPRITE_URL = "assets/ar-doggy.png";
const RABBIT_SPRITE_URL = "assets/ar-rabbit.png";
const HEART_SPRITE_FRAMES = 5;
const PUPPY_SPRITE_PARTS = {
    ears: { x: 43, y: 51, width: 403, height: 137 },
    nose: { x: 177, y: 310, width: 142, height: 82 }
};
const DOGGY_SPRITE_PARTS = {
    ears: { x: 54, y: 109, width: 359, height: 161 },
    nose: { x: 174, y: 271, width: 124, height: 87 }
};
const RABBIT_SPRITE_PARTS = {
    ears: { x: 0, y: 53, width: 417, height: 160 },
    nose: { x: 146, y: 291, width: 128, height: 76 }
};

function loadSprite(url) {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error(`Unable to load AR effect asset: ${url}`));
        image.src = url;
    });
}

function loadFaceEffectAssets() {
    if (!faceEffectAssetsPromise) {
        faceEffectAssetsPromise = Promise.all([
            loadSprite(HEART_SPRITE_URL),
            loadSprite(PUPPY_SPRITE_URL),
            loadSprite(DOGGY_SPRITE_URL),
            loadSprite(RABBIT_SPRITE_URL)
        ]).then(([hearts, puppy, doggy, rabbit]) => {
            faceEffectAssets = { hearts, puppy, doggy, rabbit };
            return faceEffectAssets;
        }).catch(error => {
            faceEffectAssetsPromise = null;
            throw error;
        });
    }
    return faceEffectAssetsPromise;
}

function loadFaceLandmarker() {
    if (!faceLandmarkerPromise) {
        faceLandmarkerPromise = (async () => {
            const vision = await import(FACE_LANDMARKER_MODULE_URL);
            const files = await vision.FilesetResolver.forVisionTasks(FACE_LANDMARKER_WASM_URL);
                        const createLandmarker = delegate =>
                vision.FaceLandmarker.createFromOptions(files, {
                    baseOptions: { modelAssetPath: FACE_LANDMARKER_MODEL_URL, delegate },
                    runningMode: "VIDEO",
                    numFaces: 5
                });
            try {
                faceLandmarker = await createLandmarker("GPU");
            } catch (gpuError) {
                console.warn("GPU delegate gagal, pakai CPU:", gpuError);
                faceLandmarker = await createLandmarker("CPU");
            }
            return faceLandmarker;
        })().catch(error => {
            faceLandmarkerPromise = null;
            throw error;
        });
    }
    return faceLandmarkerPromise;
}

function startFaceEffectLoop() {
    if (faceEffectFrame !== null || faceEffectLoading || currentHeadEffect === "none") return;
    faceEffectLoading = true;
    Promise.all([loadFaceLandmarker(), loadFaceEffectAssets()]).then(() => {
        faceEffectLoading = false;
        if (currentHeadEffect === "none") return;
        faceEffectLastFrame = 0;
        faceEffectFrame = requestAnimationFrame(renderFaceEffect);
    }).catch(error => {
        faceEffectLoading = false;
        console.error("AR effect initialization failed:", error);
        statusText.innerText = "Aset efek AR gagal dimuat. Periksa koneksi internet lalu pilih efek lagi.";
        stopFaceEffectLoop();
    });
}

function stopFaceEffectLoop() {
    if (faceEffectFrame !== null) cancelAnimationFrame(faceEffectFrame);
    faceEffectFrame = null;
    smoothedFaces = [];
    resetHeartParticles();
    faceEffectContext.clearRect(0, 0, headEffectCanvas.width, headEffectCanvas.height);
}

function resetHeartParticles() {
    smoothedFaces.forEach(face => {
        face.heartParticles = [];
        face.nextHeartSpawnAt = 0;
        face.lastHeartUpdateAt = 0;
    });
}

function resizeFaceEffectCanvas() {
    const rect = video.getBoundingClientRect();
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    if (!rect.width || !rect.height) return;

    if (faceEffectSize.width !== rect.width ||
        faceEffectSize.height !== rect.height ||
        faceEffectSize.pixelRatio !== pixelRatio) {
        faceEffectSize = { width: rect.width, height: rect.height, pixelRatio };
        headEffectCanvas.width = Math.round(rect.width * pixelRatio);
        headEffectCanvas.height = Math.round(rect.height * pixelRatio);
        headEffectCanvas.style.width = `${rect.width}px`;
        headEffectCanvas.style.height = `${rect.height}px`;
        faceEffectContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    }
}

function getFaceMeasurements(landmarks) {
    const left = landmarks[234];
    const right = landmarks[454];
    const forehead = landmarks[10];
    const chin = landmarks[152];
    const leftEye = landmarks[33];
    const rightEye = landmarks[263];
    const nose = landmarks[1];
    if (!left || !right || !forehead || !chin || !leftEye || !rightEye || !nose) return null;

    const videoWidth = video.videoWidth;
    const videoHeight = video.videoHeight;
    const eyeDistance = Math.hypot(
        (rightEye.x - leftEye.x) * videoWidth,
        (rightEye.y - leftEye.y) * videoHeight
    );
    const eyeMidpointX = (leftEye.x + rightEye.x) / 2;
    return {
        x: (left.x + right.x) * videoWidth / 2,
        y: (forehead.y + chin.y) * videoHeight / 2,
        noseX: nose.x * videoWidth,
        noseY: nose.y * videoHeight,
        width: Math.abs(right.x - left.x) * videoWidth,
        height: Math.abs(chin.y - forehead.y) * videoHeight,
        roll: Math.atan2(
            (rightEye.y - leftEye.y) * videoHeight,
            (rightEye.x - leftEye.x) * videoWidth
        ),
        yaw: eyeDistance ? Math.max(-0.45, Math.min(0.45, (nose.x - eyeMidpointX) * videoWidth / eyeDistance)) : 0
    };
}

function renderFaceEffect(timestamp) {
    faceEffectFrame = requestAnimationFrame(renderFaceEffect);
    if (currentHeadEffect === "none" || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
        faceEffectContext.clearRect(0, 0, faceEffectSize.width, faceEffectSize.height);
        return;
    }

    resizeFaceEffectCanvas();
    if (!faceLandmarker || timestamp - faceEffectLastFrame < 30) return;
    faceEffectLastFrame = timestamp;

    if (video.currentTime !== lastVideoTime) {
        lastVideoTime = video.currentTime;
        try {
            const result = faceLandmarker.detectForVideo(video, timestamp);
            const detectedFaces = result.faceLandmarks
                .map(getFaceMeasurements)
                .filter(Boolean);
            const elapsed = lastDetectionTime < 0 ? 0 : Math.min(timestamp - lastDetectionTime, 100);
            const smoothing = lastDetectionTime < 0 ? 1 : 1 - Math.exp(-elapsed / 75);
            const matches = [];

            smoothedFaces.forEach((face, faceIndex) => {
                detectedFaces.forEach((detectedFace, detectedIndex) => {
                    matches.push({
                        faceIndex,
                        detectedIndex,
                        distance: Math.hypot(face.x - detectedFace.x, face.y - detectedFace.y)
                    });
                });
            });
            matches.sort((first, second) => first.distance - second.distance);

            const matchedFaces = new Map();
            const usedFaces = new Set();
            const usedDetections = new Set();
            matches.forEach(({ faceIndex, detectedIndex }) => {
                if (usedFaces.has(faceIndex) || usedDetections.has(detectedIndex)) return;
                matchedFaces.set(detectedIndex, smoothedFaces[faceIndex]);
                usedFaces.add(faceIndex);
                usedDetections.add(detectedIndex);
            });

            smoothedFaces = detectedFaces.map((detectedFace, detectedIndex) => {
                const previousFace = matchedFaces.get(detectedIndex);
                if (!previousFace) {
                    return {
                        ...detectedFace,
                        heartParticles: [],
                        nextHeartSpawnAt: 0,
                        lastHeartUpdateAt: 0
                    };
                }

                return {
                    ...previousFace,
                    x: previousFace.x + (detectedFace.x - previousFace.x) * smoothing,
                    y: previousFace.y + (detectedFace.y - previousFace.y) * smoothing,
                    noseX: previousFace.noseX + (detectedFace.noseX - previousFace.noseX) * smoothing,
                    noseY: previousFace.noseY + (detectedFace.noseY - previousFace.noseY) * smoothing,
                    width: previousFace.width + (detectedFace.width - previousFace.width) * smoothing,
                    height: previousFace.height + (detectedFace.height - previousFace.height) * smoothing,
                    roll: previousFace.roll + (detectedFace.roll - previousFace.roll) * smoothing,
                    yaw: previousFace.yaw + (detectedFace.yaw - previousFace.yaw) * smoothing
                };
            });

            if (smoothedFaces.length) {
                lastDetectionTime = timestamp;
            } else {
                lastDetectionTime = -1;
            }
        } catch (error) {
            console.error("Face tracking failed:", error);
            statusText.innerText = "Pelacakan wajah gagal. Coba pilih efek AR lagi.";
            smoothedFaces = [];
            stopFaceEffectLoop();
            return;
        }
    }

    faceEffectContext.clearRect(0, 0, faceEffectSize.width, faceEffectSize.height);
    if (!smoothedFaces.length) return;

    const scale = Math.max(
        faceEffectSize.width / video.videoWidth,
        faceEffectSize.height / video.videoHeight
    );
    const cropX = (video.videoWidth * scale - faceEffectSize.width) / 2;
    const cropY = (video.videoHeight * scale - faceEffectSize.height) / 2;
    smoothedFaces.forEach(smoothedFace => {
        const face = {
            x: faceEffectSize.width - (smoothedFace.x * scale - cropX),
            y: smoothedFace.y * scale - cropY,
            noseX: faceEffectSize.width - (smoothedFace.noseX * scale - cropX),
            noseY: smoothedFace.noseY * scale - cropY,
            width: smoothedFace.width * scale,
            height: smoothedFace.height * scale,
            roll: -smoothedFace.roll,
            yaw: -smoothedFace.yaw,
            heartState: smoothedFace
        };
        drawFaceEffect(faceEffectContext, currentHeadEffect, face, timestamp);
    });
}

function drawHeadEffect(ctx, width, height, crop) {
    if (currentHeadEffect === "none" || !smoothedFaces.length) return;

    const previewScale = Math.max(
        faceEffectSize.width / video.videoWidth,
        faceEffectSize.height / video.videoHeight
    );
    const previewCropX = (video.videoWidth * previewScale - faceEffectSize.width) / 2;
    const previewCropY = (video.videoHeight * previewScale - faceEffectSize.height) / 2;
    const scaleX = width / crop.sw;
    const scaleY = height / crop.sh;
    smoothedFaces.forEach(smoothedFace => {
        const face = {
            x: (crop.sx + crop.sw - smoothedFace.x) * scaleX,
            y: (smoothedFace.y - crop.sy) * scaleY,
            noseX: (crop.sx + crop.sw - smoothedFace.noseX) * scaleX,
            noseY: (smoothedFace.noseY - crop.sy) * scaleY,
            width: smoothedFace.width * scaleX,
            height: smoothedFace.height * scaleY,
            roll: -smoothedFace.roll,
            yaw: -smoothedFace.yaw,
            heartState: smoothedFace
        };
        drawFaceEffect(ctx, currentHeadEffect, face, performance.now(), {
            advanceHearts: false,
            heartTransform: {
                scale: 1 / previewScale,
                offsetX: crop.sw - ((faceEffectSize.width + previewCropX) / previewScale - crop.sx),
                offsetY: (previewCropY / previewScale) - crop.sy
            }
        });
    });
}

function drawFaceEffect(ctx, effect, face, timestamp, options = {}) {
    const { x, y, width, height } = face;
    if (!width || !height || !faceEffectAssets) return;

    if (effect === "hearts") {
        drawLoveHeartParticles(ctx, face, timestamp, options);
        return;
    }

    if (effect === "puppy") {
        drawPuppyEffect(ctx, face, faceEffectAssets.puppy, PUPPY_SPRITE_PARTS);
        return;
    }

    if (effect === "doggy") {
        drawPuppyEffect(ctx, face, faceEffectAssets.doggy, DOGGY_SPRITE_PARTS);
        return;
    }

    if (effect === "rabbit") {
        drawPuppyEffect(ctx, face, faceEffectAssets.rabbit, RABBIT_SPRITE_PARTS);
        return;
    }
}

function drawPuppyEffect(ctx, face, sprite, parts) {
    const { x, y, width, height } = face;
    const roll = face.roll || 0;
    const perspective = 1 - Math.min(0.18, Math.abs(face.yaw || 0) * 0.28);
    const earWidth = width * 1.3;
    const earHeight = earWidth * parts.ears.height / parts.ears.width;
    const noseWidth = width * 0.4;
    const noseHeight = noseWidth * parts.nose.height / parts.nose.width;
    const noseOffsetX = (face.noseX ?? x) - x;
    const noseOffsetY = (face.noseY ?? y) - y;
    const noseLocalX = noseOffsetX * Math.cos(roll) + noseOffsetY * Math.sin(roll);
    const noseLocalY = -noseOffsetX * Math.sin(roll) + noseOffsetY * Math.cos(roll);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(roll);
    ctx.scale(perspective, 1);
    ctx.drawImage(
        sprite,
        parts.ears.x,
        parts.ears.y,
        parts.ears.width,
        parts.ears.height,
        -earWidth / 2,
        -height * 0.98,
        earWidth,
        earHeight
    );
    ctx.drawImage(
        sprite,
        parts.nose.x,
        parts.nose.y,
        parts.nose.width,
        parts.nose.height,
        noseLocalX - noseWidth / 2,
        noseLocalY - noseHeight * 0.42,
        noseWidth,
        noseHeight
    );
    ctx.restore();
}

function drawLoveHeartParticles(ctx, face, timestamp, options) {
    const transform = options.heartTransform || { scale: 1, offsetX: 0, offsetY: 0 };
    const heartState = face.heartState;

    if (options.advanceHearts !== false && heartState) {
        const elapsed = heartState.lastHeartUpdateAt
            ? Math.min((timestamp - heartState.lastHeartUpdateAt) / 1000, 0.05)
            : 0;
        heartState.lastHeartUpdateAt = timestamp;

        for (let index = heartState.heartParticles.length - 1; index >= 0; index--) {
            const particle = heartState.heartParticles[index];
            particle.x += particle.velocityX * elapsed;
            particle.y -= particle.riseSpeed * elapsed;
            particle.life += elapsed;
            const progress = particle.life / particle.maxLife;
            const growth = easeInOut(progress);
            particle.size = particle.startSize + (particle.targetSize - particle.startSize) * growth;
            particle.opacity = getHeartOpacity(progress, particle.maxOpacity);
            if (particle.life >= particle.maxLife || particle.y + particle.size < 0) {
                heartState.heartParticles.splice(index, 1);
            }
        }

        if (!heartState.nextHeartSpawnAt) {
            heartState.heartParticles.push(createHeartParticle(face));
            heartState.heartParticles.push(createHeartParticle(face));
            heartState.nextHeartSpawnAt = timestamp + randomBetween(70, 100);
        } else if (timestamp >= heartState.nextHeartSpawnAt && heartState.heartParticles.length < 40) {
            const batchSize = Math.random() < 0.18 ? 2 : 1;
            for (let index = 0; index < batchSize && heartState.heartParticles.length < 40; index++) {
                heartState.heartParticles.push(createHeartParticle(face));
            }
            heartState.nextHeartSpawnAt = timestamp + randomBetween(70, 100);
        }
    }

    ctx.save();
    (heartState?.heartParticles || []).forEach(particle => {
        if (particle.opacity <= 0.005) return;

        ctx.save();
        ctx.globalAlpha = particle.opacity;
        ctx.translate(
            particle.x * transform.scale + transform.offsetX,
            particle.y * transform.scale + transform.offsetY
        );
        ctx.rotate(particle.rotation + particle.rotationSpeed * particle.life);
        ctx.drawImage(
            faceEffectAssets.hearts,
            particle.color * 100, 0, 100, 100,
            -particle.size * transform.scale / 2,
            -particle.size * transform.scale / 2,
            particle.size * transform.scale,
            particle.size * transform.scale
        );
        ctx.restore();
    });
    ctx.restore();
}

function createHeartParticle(face) {
    const { width, height } = face;
    const sideSpawn = Math.random() < 0.3;
    const offsetX = sideSpawn
        ? (Math.random() < 0.5 ? -1 : 1) * randomBetween(0.32, 0.46) * width
        : randomBetween(-0.32, 0.32) * width;
    const offsetY = sideSpawn
        ? -randomBetween(0.68, 0.84) * height
        : -randomBetween(0.72, 0.9) * height;
    const roll = face.roll || 0;
    const perspective = 1 - Math.min(0.18, Math.abs(face.yaw || 0) * 0.28);
    const rotatedX = offsetX * perspective * Math.cos(roll) - offsetY * Math.sin(roll);
    const rotatedY = offsetX * perspective * Math.sin(roll) + offsetY * Math.cos(roll);
    const color = Math.floor(Math.random() * HEART_SPRITE_FRAMES);
    const targetSize = Math.max(18, randomBetween(0.1, 0.17) * width);
    const startSize = targetSize * randomBetween(0.55, 0.76);
    const maxLife = randomBetween(1.8, 2.7);
    const particleX = face.x + rotatedX;
    const headTop = face.y - height * 0.58;
    const particleY = Math.min(face.y + rotatedY, headTop - height * 0.1);
    const maxRise = height * 0.3;
    const riseDistance = Math.min(maxRise, Math.max(6, particleY - headTop));

    return {
        x: particleX,
        y: particleY,
        velocityX: randomBetween(-0.045, 0.045) * width,
        riseSpeed: riseDistance / maxLife * randomBetween(0.92, 1),
        size: startSize,
        startSize,
        targetSize,
        opacity: 0,
        maxOpacity: randomBetween(0.48, 0.64),
        rotation: randomBetween(-0.12, 0.12),
        rotationSpeed: randomBetween(-0.035, 0.035),
        color,
        life: 0,
        maxLife
    };
}

function getHeartOpacity(progress, maxOpacity) {
    const fadeIn = smoothStep(progress / 0.18);
    const fadeOut = smoothStep((1 - progress) / 0.28);
    const midFlightOpacity = 0.82 + 0.18 * smoothStep((progress - 0.18) / 0.48);
    return maxOpacity * Math.min(fadeIn, fadeOut) * midFlightOpacity;
}

function easeInOut(value) {
    const progress = Math.max(0, Math.min(1, value));
    return progress * progress * (3 - 2 * progress);
}

function smoothStep(value) {
    const progress = Math.max(0, Math.min(1, value));
    return progress * progress * (3 - 2 * progress);
}

function randomBetween(minimum, maximum) {
    return minimum + Math.random() * (maximum - minimum);
}


//   COUNTDOWN

let cancelActiveCountdown = null;

function countdown(sec) {
    return new Promise(resolve => {
        if (!countdownRingEl.childElementCount) {
            for (let index = 0; index < 48; index++) {
                const tick = document.createElement("span");
                tick.className = "countdown-tick";
                tick.style.setProperty("--tick-angle", `${index * 7.5}deg`);
                if (index % 4 === 0) tick.classList.add("is-major");
                countdownRingEl.appendChild(tick);
            }
        }

        const ticks = Array.from(countdownRingEl.children);
        const startTime = performance.now();
        let lastAnnouncedRemaining = null;

        const finish = () => {
            clearInterval(int);
            cancelActiveCountdown = null;
            countdownEl.classList.remove("is-active");
            countdownNumberEl.textContent = "";
            ticks.forEach(tick => tick.classList.remove("is-active"));
            resolve();
        };

        const renderCountdown = () => {
            const elapsed = performance.now() - startTime;
            const remaining = sec - Math.floor(elapsed / 1000);
            if (remaining !== lastAnnouncedRemaining && remaining >= 0) {
                playTone(remaining === 0 ? 1320 : 880, remaining === 0 ? 0.16 : 0.07);
                lastAnnouncedRemaining = remaining;
            }
            countdownNumberEl.textContent = remaining;
            const clearedTickCount = Math.floor((elapsed % 1000) / 1000 * ticks.length);
            ticks.forEach((tick, index) => {
                tick.classList.toggle("is-active", index >= clearedTickCount);
            });
            return remaining;
        };

        countdownEl.classList.add("is-active");
        renderCountdown();
        const int = setInterval(() => {
            if (renderCountdown() <= 0) finish();
        }, 16);

        cancelActiveCountdown = finish;
    });
}


function wait(ms) {

    return new Promise(resolve =>
        setTimeout(resolve, ms)
    );

}


function loadImage(src) {


    return new Promise((resolve, reject) => {

        const img = new Image();

        img.onload = () => resolve(img);

        img.onerror = () =>
            reject(
                new Error(
                    "Gagal memuat gambar: " + src +
                    " (pastikan file ada di lokasi tersebut, dan " +
                    "buka wednbOOth lewat local server, bukan " +
                    "langsung dobel-klik index.html)"
                )
            );

        img.src = src;

    });

}



function traceRoundedRectangle(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
}


function drawRoundedImage(
    ctx,
    img,
    x,
    y,
    width,
    height,
    radius
) {

    ctx.save();

    traceRoundedRectangle(ctx, x, y, width, height, radius);

    ctx.clip();

    ctx.drawImage(img, x, y, width, height);

    ctx.restore();

}



async function drawFrameBackground(
    ctx,
    width,
    height,
    framePattern = currentFramePattern,
    frameColor = currentFrameColor
) {

    if (!framePattern) {

        ctx.fillStyle = frameColor;

        ctx.fillRect(0, 0, width, height);

        return;

    }


    //PATTERN

    const patternImage = await loadImage(framePattern);

    const scale = Math.max(
        width / patternImage.width,
        height / patternImage.height
    );

    const drawWidth = patternImage.width * scale;
    const drawHeight = patternImage.height * scale;

    const dx = (width - drawWidth) / 2;
    const dy = (height - drawHeight) / 2;

    ctx.drawImage(patternImage, dx, dy, drawWidth, drawHeight);

}


//   CREATE PHOTO STRIP

async function createStrip() {
    const displayedPhotoImgs = Array.from(photosContainer.querySelectorAll("img"));

    if (!displayedPhotoImgs.length) {

        throw new Error("Belum ada foto di strip.");

    }


    const nativeWidth =
        displayedPhotoImgs[0].naturalWidth ||
        displayedPhotoImgs[0].width;

    const stripRect = strip.getBoundingClientRect();

    const firstPhotoRect =
        displayedPhotoImgs[0].getBoundingClientRect();

    const scale = nativeWidth / firstPhotoRect.width;


    const canvas = document.createElement("canvas");

    canvas.width = Math.round(stripRect.width * scale);

    canvas.height = Math.round(stripRect.height * scale);

    const ctx = canvas.getContext("2d");


    await drawFrameBackground(ctx, canvas.width, canvas.height);


    displayedPhotoImgs.forEach(imgEl => {

        const r = imgEl.getBoundingClientRect();

        const x = (r.left - stripRect.left) * scale;
        const y = (r.top - stripRect.top) * scale;
        const width = r.width * scale;
        const height = r.height * scale;

        const radius =
            (parseFloat(getComputedStyle(imgEl).borderRadius) || 0) * scale;

        drawRoundedImage(ctx, imgEl, x, y, width, height, radius);

    });

    const logoEl = document.getElementById("logoStrip");

    if (logoEl && logoEl.complete && logoEl.naturalWidth > 0) {

        const r = logoEl.getBoundingClientRect();

        const logoOpacity =
            parseFloat(getComputedStyle(logoEl).opacity);

        ctx.save();

        ctx.globalAlpha = isNaN(logoOpacity) ? 1 : logoOpacity;

        ctx.drawImage(
            logoEl,
            (r.left - stripRect.left) * scale,
            (r.top - stripRect.top) * scale,
            r.width * scale,
            r.height * scale
        );

        ctx.restore();

    }


    return canvas;

}



function dataUrlToBlob(dataUrl) {

    const [header, base64] = dataUrl.split(",");

    const mimeMatch = header.match(/data:(.*);base64/);

    const mime = mimeMatch ? mimeMatch[1] : "application/octet-stream";

    const binary = atob(base64);

    const bytes = new Uint8Array(binary.length);

    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }

    return new Blob([bytes], { type: mime });

}

function downloadDataUrl(dataUrl, filename, preOpenedWindow) {

    if (isIOS()) {


        let blobUrl;

        try {

            const blob = dataUrlToBlob(dataUrl);

            blobUrl = URL.createObjectURL(blob);

        } catch (blobError) {

            console.error("Gagal membuat blob untuk iOS:", blobError);

            if (preOpenedWindow) {
                preOpenedWindow.close();
            }

            alert(
                "Gagal menyiapkan gambar untuk didownload. Coba lagi."
            );

            return;

        }

        const win = preOpenedWindow || window.open(blobUrl, "_blank");

        if (!win) {

            alert(
                "Pop-up diblokir. Izinkan pop-up untuk situs ini lalu " +
                "coba download lagi, atau screenshot hasilnya."
            );

            URL.revokeObjectURL(blobUrl);

            return;

        }

        if (preOpenedWindow) {

            try {

                win.location.href = blobUrl;

            } catch (navError) {

                console.warn(
                    "Gagal mengisi tab yang sudah dibuka, fallback ke window.open:",
                    navError
                );

                window.open(blobUrl, "_blank");

            }

        }

        statusText.innerText =
            "Tekan & tahan gambar, lalu pilih \"Simpan ke Foto\"";

        setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);

        return;

    }

    try {

        const blob = dataUrlToBlob(dataUrl);

        const blobUrl = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = blobUrl;

        link.download = filename;

        document.body.appendChild(link);

        link.click();

        document.body.removeChild(link);

        setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);

        statusText.innerText = "Download success!";

    } catch (blobError) {

        console.warn(
            "Blob download gagal, fallback ke data URL langsung:",
            blobError
        );

        const link = document.createElement("a");

        link.href = dataUrl;

        link.download = filename;

        document.body.appendChild(link);

        link.click();

        document.body.removeChild(link);

        statusText.innerText = "Download success!";

    }

}

function downloadBlob(blob, filename, preOpenedWindow) {
    const blobUrl = URL.createObjectURL(blob);

    if (isIOS()) {
        const win = preOpenedWindow || window.open(blobUrl, "_blank");
        if (!win) {
            URL.revokeObjectURL(blobUrl);
            alert("Pop-up diblokir. Izinkan pop-up untuk menyimpan file.");
            return;
        }

        if (preOpenedWindow) {
            try {
                win.location.href = blobUrl;
            } catch (error) {
                console.warn("Could not open the video in the prepared tab:", error);
                window.open(blobUrl, "_blank");
            }
        }
        statusText.innerText = "Video dibuka di tab baru untuk disimpan.";
        setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
        return;
    }

    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
    statusText.innerText = "Download success!";
}

async function recordCanvasVideo(canvas, renderFrame, durationMs, mimeType) {
    let stream;
    let recorder;
    let animationFrame;
    let stopTimer;

    try {
        renderFrame();
        stream = canvas.captureStream(24);
        recorder = mimeType
            ? new MediaRecorder(stream, { mimeType })
            : new MediaRecorder(stream);

        return await new Promise((resolve, reject) => {
            const chunks = [];
            recorder.ondataavailable = event => {
                if (event.data && event.data.size) chunks.push(event.data);
            };
            recorder.onerror = event => {
                reject(event.error || new Error("Gagal merekam video ber-frame."));
            };
            recorder.onstop = () => {
                if (!chunks.length) {
                    reject(new Error("Video ber-frame tidak berisi data."));
                    return;
                }
                resolve(new Blob(chunks, {
                    type: recorder.mimeType || mimeType || "video/webm"
                }));
            };

            try {
                recorder.start();
                const render = () => {
                    renderFrame();
                    animationFrame = requestAnimationFrame(render);
                };
                animationFrame = requestAnimationFrame(render);
                stopTimer = setTimeout(() => {
                    if (recorder.state !== "inactive") recorder.stop();
                }, durationMs);
            } catch (error) {
                reject(error);
            }
        });
    } finally {
        if (stopTimer) clearTimeout(stopTimer);
        if (animationFrame !== undefined) cancelAnimationFrame(animationFrame);
        if (recorder && recorder.state !== "inactive") recorder.stop();
        if (stream) stream.getTracks().forEach(track => track.stop());
    }
}

async function createFramedLivePhoto() {
    const previewVideos = Array.from(livePhotoVideos.querySelectorAll("video"));
    const framePattern = currentFramePattern;
    const frameColor = currentFrameColor;
    if (!livePhotoClips.length || previewVideos.length !== livePhotoClips.length) {
        throw new Error("Belum semua cuplikan Live Photo siap.");
    }

    const stripRect = livePhotoStrip.getBoundingClientRect();
    const previewRects = previewVideos.map(preview => preview.getBoundingClientRect());
    if (!stripRect.width || !stripRect.height || previewRects.some(rect => !rect.width || !rect.height)) {
        throw new Error("Preview Live Photo belum siap untuk diunduh.");
    }

    const sources = livePhotoClips.map(() => {
        const source = document.createElement("video");
        source.muted = true;
        source.loop = true;
        source.playsInline = true;
        source.preload = "auto";
        return source;
    });

    let segmentUrl;
    let segmentVideo;

    try {
        await Promise.all(sources.map((source, index) => new Promise((resolve, reject) => {
            source.onloadeddata = resolve;
            source.onerror = () => reject(new Error("Tidak dapat memuat cuplikan Live Photo."));
            source.src = livePhotoClips[index].url;
            if (source.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) resolve();
        })));

        const sourceWidth = sources[0].videoWidth;
        const scale = Math.min(sourceWidth / previewRects[0].width, 720 / stripRect.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(stripRect.width * scale);
        if (canvas.width % 2) canvas.width++;
        const outputScale = canvas.width / stripRect.width;
        canvas.height = Math.round(stripRect.height * outputScale);
        if (canvas.height % 2) canvas.height++;

        const context = canvas.getContext("2d");
        if (!context) throw new Error("Tidak dapat menyiapkan video ber-frame.");
        context.imageSmoothingQuality = "high";
        await drawFrameBackground(context, canvas.width, canvas.height, framePattern, frameColor);

        const logo = document.getElementById("livePhotoLogo");
        if (logo && logo.complete && logo.naturalWidth > 0) {
            const rect = logo.getBoundingClientRect();
            const opacity = parseFloat(getComputedStyle(logo).opacity);
            context.save();
            context.globalAlpha = Number.isNaN(opacity) ? 1 : opacity;
            context.drawImage(
                logo,
                (rect.left - stripRect.left) * outputScale,
                (rect.top - stripRect.top) * outputScale,
                rect.width * outputScale,
                rect.height * outputScale
            );
            context.restore();
        }

        const videoPlacements = sources.map((source, index) => {
            const rect = previewRects[index];
            return {
                source,
                x: (rect.left - stripRect.left) * outputScale,
                y: (rect.top - stripRect.top) * outputScale,
                width: rect.width * outputScale,
                height: rect.height * outputScale,
                radius: (parseFloat(getComputedStyle(previewVideos[index]).borderRadius) || 0) * outputScale
            };
        });

        await Promise.all(sources.map(source => source.play()));
        const mimeType = getSupportedVideoMimeType();
        const renderStripFrame = () => {
            videoPlacements.forEach(placement => {
                drawRoundedImage(
                    context,
                    placement.source,
                    placement.x,
                    placement.y,
                    placement.width,
                    placement.height,
                    placement.radius
                );
            });
        };
        const segmentDurationMs = livePhotoClips[0].durationMs || 3000;
        const framedSegment = await recordCanvasVideo(
            canvas,
            renderStripFrame,
            segmentDurationMs,
            mimeType
        );

        sources.forEach(source => source.pause());
        segmentUrl = URL.createObjectURL(framedSegment);
        segmentVideo = document.createElement("video");
        segmentVideo.muted = true;
        segmentVideo.loop = true;
        segmentVideo.playsInline = true;
        segmentVideo.preload = "auto";
        await new Promise((resolve, reject) => {
            segmentVideo.onloadeddata = resolve;
            segmentVideo.onerror = () => reject(new Error("Tidak dapat mengulang video ber-frame."));
            segmentVideo.src = segmentUrl;
            if (segmentVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) resolve();
        });
        await segmentVideo.play();

        const repeatedCanvas = document.createElement("canvas");
        repeatedCanvas.width = canvas.width;
        repeatedCanvas.height = canvas.height;
        const repeatedContext = repeatedCanvas.getContext("2d");
        if (!repeatedContext) throw new Error("Tidak dapat menyiapkan pengulangan video.");
        const renderRepeatedFrame = () => {
            repeatedContext.drawImage(
                segmentVideo,
                0,
                0,
                repeatedCanvas.width,
                repeatedCanvas.height
            );
        };
        const repeatedVideo = await recordCanvasVideo(
            repeatedCanvas,
            renderRepeatedFrame,
            segmentDurationMs * 2,
            mimeType
        );
        return {
            blob: repeatedVideo,
            extension: repeatedVideo.type.includes("mp4") ? "mp4" : "webm"
        };
    } finally {
        if (segmentVideo) {
            segmentVideo.pause();
            segmentVideo.removeAttribute("src");
            segmentVideo.load();
        }
        if (segmentUrl) URL.revokeObjectURL(segmentUrl);
        sources.forEach(source => {
            source.pause();
            source.removeAttribute("src");
            source.load();
        });
    }
}

downloadSelected.onclick = async () => {
    if (!photos.length) {
        alert("Ambil foto dulu!");
        return;
    }

    const downloadSessionId = captureSessionId;
    const iosPreOpenedWindow = isIOS() ? window.open("", "_blank") : null;
    const exportingLivePhoto = currentResultFormat === "live";
    downloadSelected.disabled = true;
    if (exportingLivePhoto) {
        captureBtn.disabled = true;
        layoutBtn.disabled = true;
        resetBtn.disabled = true;
        formatButtons.forEach(button => {
            button.disabled = true;
        });
    }

    try {
        if (currentResultFormat === "photo") {
            statusText.innerText = "Menyiapkan gambar JPG...";
            const canvas = await createStrip();
            downloadDataUrl(
                canvas.toDataURL("image/jpeg", 0.92),
                `wednbooth_${++photoCount}.jpg`,
                iosPreOpenedWindow
            );
        } else if (currentResultFormat === "live" && livePhotoClips.length) {
            const durationSeconds = Math.round((livePhotoClips[0].durationMs || 3000) / 1000);
            statusText.innerText = `Menyiapkan Live Photo ${durationSeconds} detik x 2...`;
            const result = await createFramedLivePhoto();
            downloadBlob(result.blob, `wednbooth_live.${result.extension}`, iosPreOpenedWindow);
        } else if (currentResultFormat === "gif" && gifDataUrl) {
            const frame = selectedGifFrame;
            let gif = frame === "none"
                ? gifDataUrl
                : frame === cachedGifFrame
                    ? cachedFramedGifDataUrl
                    : null;

            if (!gif) {
                const frameButton = gifFrameButtons.find(button => button.dataset.gifFrame === frame);
                const frameLabel = frameButton
                    ? frameButton.getAttribute("aria-label") || frame
                    : frame;
                statusText.innerText = frame === "none"
                    ? "Menyiapkan GIF..."
                    : `Menyiapkan GIF dengan frame ${frameLabel}...`;
                gif = await createGifFromPhotos(frame);
                if (downloadSessionId !== captureSessionId) {
                    if (iosPreOpenedWindow) iosPreOpenedWindow.close();
                    return;
                }
                cachedGifFrame = frame;
                cachedFramedGifDataUrl = gif;
                if (selectedGifFrame === frame && currentResultFormat === "gif") {
                    renderSelectedGifPreview();
                }
            }

            downloadDataUrl(gif, "wednbooth.gif", iosPreOpenedWindow);
            statusText.innerText = "GIF siap diunduh.";
        } else {
            throw new Error("Format hasil yang dipilih belum tersedia.");
        }
    } catch (error) {
        console.error("Download failed:", error);
        if (iosPreOpenedWindow) iosPreOpenedWindow.close();
        alert(`Download gagal: ${error.message}`);
        statusText.innerText = "Download failed";
    } finally {
        if (exportingLivePhoto) {
            captureBtn.disabled = false;
            layoutBtn.disabled = false;
            resetBtn.disabled = false;
            updateFormatAvailability();
        }
        if (downloadSessionId === captureSessionId) {
            downloadSelected.disabled = !photos.length;
        }
    }
};


//RESET

resetBtn.onclick = () => {

    captureSessionId++;
    if (cancelActiveCountdown) cancelActiveCountdown();
    clearResultMedia();
    photos = [];

    strip.appendChild(document.getElementById("logoStrip"));
    photosContainer.innerHTML = "";
    strip.classList.remove("show");
    clearPrintAnimation();

    setFrameColor("#ffffff", "White");

    setFilter("none", "Normal");

    setLayout(1);

    setTimer(0, "Off");

    statusText.innerText =
        "Reset selesai";

};

function setControlsLocked(locked) {
        [layoutBtn, filterBtn, headEffectBtn, timerBtn, downloadJPG, downloadGIF].forEach(btn => {
        btn.disabled = locked;
    });
    captureBtn.disabled = locked;
    if (locked) closeAllDropdowns();
}

window.addEventListener("pagehide", () => {

    stopLivePhotoRecorder();

    if (cameraStream) {

        cameraStream.getTracks().forEach(track => track.stop());

    }

});

window.addEventListener("pageshow", event => {
    if (event.persisted) startCamera();
});

const delegatedActions = new Map([
    ["toggleMenu", toggleMenu],
    ["setLayout", setLayout],
    ["setFilter", setFilter],
    ["setHeadEffect", setHeadEffect],
    ["setTimer", setTimer],
    ["setFrameColor", setFrameColor],
    ["setFramePattern", setFramePattern],
    ["toggleCustomColorPanel", toggleCustomColorPanel]
]);

document.addEventListener("click", event => {
    const trigger = event.target.closest("[data-action]");
    if (!trigger) return;

    const action = delegatedActions.get(trigger.dataset.action);
    if (!action) {
        throw new Error(`Unknown app action: ${trigger.dataset.action}`);
    }

    const args = JSON.parse(trigger.dataset.actionArgs || "[]");
    if (!Array.isArray(args)) {
        throw new TypeError("App action arguments must be a JSON array.");
    }

    if (trigger.dataset.actionEvent === "true") {
        args.push(event);
    }

    action(...args);
});

applyFramePreview();

/* =========================================================
   BOLA MATA (logo di header)
   Pupil mengikuti kursor/sentuhan, melirik acak saat diam,
   dan berkedip sesekali.
   ========================================================= */

(function initEyes() {

    const eyes = Array.from(document.querySelectorAll(".eye"));

    if (!eyes.length) return;

    let lastMove = 0;

    function setGaze(eye, gx, gy) {
        eye.style.setProperty("--gx", gx.toFixed(3));
        eye.style.setProperty("--gy", gy.toFixed(3));
    }

    function lookAt(x, y) {

        eyes.forEach(eye => {

            const r = eye.getBoundingClientRect();

            const dx = x - (r.left + r.width / 2);
            const dy = y - (r.top + r.height / 2);

            const dist = Math.hypot(dx, dy) || 1;
            const power = Math.min(dist / 150, 1);

            setGaze(eye, (dx / dist) * power, (dy / dist) * power);

        });

    }

    function onPointer(e) {

        const p = e.touches ? e.touches[0] : e;

        if (!p) return;

        lastMove = Date.now();

        lookAt(p.clientX, p.clientY);

    }

    window.addEventListener("pointermove", onPointer);
    window.addEventListener("touchmove", onPointer, { passive: true });

    // Melirik acak kalau tidak ada gerakan
    setInterval(() => {

        if (Date.now() - lastMove < 2500) return;

        const gx = Math.random() * 2 - 1;
        const gy = Math.random() * 2 - 1;

        eyes.forEach(eye => setGaze(eye, gx, gy));

    }, 1400);

    // Berkedip
    function blink() {

        eyes.forEach(eye => eye.classList.add("blink"));

        setTimeout(() => {
            eyes.forEach(eye => eye.classList.remove("blink"));
        }, 140);

        setTimeout(blink, 2500 + Math.random() * 2500);

    }

    setTimeout(blink, 2000);

})();