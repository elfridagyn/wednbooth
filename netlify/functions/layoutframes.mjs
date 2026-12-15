import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { getStore } from "@netlify/blobs";

const STORE_NAME = "wednbooth-layoutframes";
const META_PREFIX = "layout:meta:";
const PNG_PREFIX = "layout:png:";
const COOKIE_NAME = "layoutframe_session";
const SESSION_TTL_SECONDS = 8 * 60 * 60;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const MAX_BODY_CHARS = 5_800_000;
const MAX_IMAGE_PIXELS = 12_000_000;
const CATEGORIES = new Set(["Single", "Strip", "Grid"]);

const json = (body, status = 200, headers = {}) =>
    new Response(JSON.stringify(body), {
        status,
        headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
            ...headers
        }
    });

function getAdminPassword() {
    return process.env.LAYOUTFRAME_ADMIN_PASSWORD || "";
}

function setSessionCookie(request, token, maxAge) {
    const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
    return `${COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`;
}

function createSessionToken(expiresAt, password) {
    const payload = String(expiresAt);
    const signature = createHmac("sha256", password).update(payload).digest("base64url");
    return `${payload}.${signature}`;
}

function hasAdminSession(request, password) {
    if (!password) return false;
    const cookies = (request.headers.get("cookie") || "").split(";");
    const value = cookies.map(cookie => cookie.trim()).find(cookie => cookie.startsWith(`${COOKIE_NAME}=`));
    if (!value) return false;

    const [expiresAt, signature, extra] = value.slice(COOKIE_NAME.length + 1).split(".");
    if (extra !== undefined || !/^\d{13}$/.test(expiresAt) || Number(expiresAt) <= Date.now()) return false;

    const expected = createHmac("sha256", password).update(expiresAt).digest();
    let received;
    try {
        received = Buffer.from(signature, "base64url");
    } catch {
        return false;
    }
    return received.length === expected.length && timingSafeEqual(received, expected);
}

function secretMatches(provided, expected) {
    const providedHash = createHash("sha256").update(provided).digest();
    const expectedHash = createHash("sha256").update(expected).digest();
    return timingSafeEqual(providedHash, expectedHash);
}

async function readJson(request) {
    const contentType = (request.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    if (contentType !== "application/json") {
        return { error: json({ error: "Content-Type harus application/json." }, 415) };
    }

    const raw = await request.text();
    if (raw.length > MAX_BODY_CHARS) {
        return { error: json({ error: "Request terlalu besar. Maksimal ukuran PNG adalah 4 MB." }, 413) };
    }
    try {
        return { body: JSON.parse(raw) };
    } catch {
        return { error: json({ error: "JSON request tidak valid." }, 400) };
    }
}

function normalizeLayout(body) {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name || name.length > 60) throw new Error("Nama layout wajib diisi (maksimal 60 karakter).");
    if (!CATEGORIES.has(body.category)) throw new Error("Kategori layout tidak valid.");
    if (!Array.isArray(body.slots) || body.slots.length < 1 || body.slots.length > 8) {
        throw new Error("Layout harus memiliki 1 sampai 8 area foto.");
    }

    const slots = body.slots.map(slot => {
        if (!slot || typeof slot !== "object") throw new Error("Area foto tidak valid.");
        const { x, y, width, height } = slot;
        if (![x, y, width, height].every(Number.isFinite) ||
            x < 0 || y < 0 || width <= 0 || height <= 0 ||
            x + width > 1.00001 || y + height > 1.00001) {
            throw new Error("Setiap area foto harus berada di dalam PNG.");
        }
        return { x, y, width, height };
    });

    const encoded = body.pngBase64;
    if (typeof encoded !== "string" || encoded.length > Math.ceil(MAX_IMAGE_BYTES / 3) * 4 ||
        encoded.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) {
        throw new Error("File PNG tidak valid.");
    }
    const png = Buffer.from(encoded, "base64");
    if (!png.length || png.length > MAX_IMAGE_BYTES) throw new Error("Ukuran PNG maksimal 4 MB.");
    if (png.length < 24 || !png.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ||
        png.readUInt32BE(8) !== 13 || png.toString("ascii", 12, 16) !== "IHDR") {
        throw new Error("File yang diunggah bukan PNG yang valid.");
    }

    const width = png.readUInt32BE(16);
    const height = png.readUInt32BE(20);
    if (!width || !height || width * height > MAX_IMAGE_PIXELS) {
        throw new Error("Dimensi PNG terlalu besar. Maksimal 12 megapiksel.");
    }

    return { name, category: body.category, slots, png, width, height };
}

function publicLayout(layout) {
    return {
        id: layout.id,
        name: layout.name,
        category: layout.category,
        width: layout.width,
        height: layout.height,
        slots: layout.slots,
        createdAt: layout.createdAt,
        imageUrl: `/api/layoutframes?asset=${encodeURIComponent(layout.id)}`
    };
}

async function listLayouts(store) {
    const { blobs } = await store.list({ prefix: META_PREFIX });
    const layouts = await Promise.all(blobs.map(blob => store.get(blob.key, { type: "json" })));
    return layouts.filter(Boolean).sort((a, b) => a.createdAt - b.createdAt).map(publicLayout);
}

async function getImage(store, id) {
    if (!/^[a-f0-9]{24}$/.test(id)) return new Response("Not found", { status: 404 });
    const png = await store.get(`${PNG_PREFIX}${id}`, { type: "arrayBuffer" });
    if (!png) return new Response("Not found", { status: 404 });
    return new Response(png, {
        headers: {
            "Content-Type": "image/png",
            "Cache-Control": "public, max-age=3600",
            "X-Content-Type-Options": "nosniff"
        }
    });
}

async function saveLayout(store, body) {
    let layout;
    try {
        layout = normalizeLayout(body);
    } catch (error) {
        return json({ error: error.message }, 400);
    }

    const { blobs } = await store.list({ prefix: META_PREFIX });
    if (blobs.length >= 100) return json({ error: "Maksimal 100 custom layout." }, 409);

    const id = randomBytes(12).toString("hex");
    const createdAt = Date.now();
    const metadata = {
        id,
        name: layout.name,
        category: layout.category,
        width: layout.width,
        height: layout.height,
        slots: layout.slots,
        createdAt
    };
    const arrayBuffer = layout.png.buffer.slice(
        layout.png.byteOffset,
        layout.png.byteOffset + layout.png.byteLength
    );
    await store.set(`${PNG_PREFIX}${id}`, arrayBuffer, { metadata: { type: "image/png" } });
    await store.setJSON(`${META_PREFIX}${id}`, metadata);
    return json({ layout: publicLayout(metadata) }, 201);
}

async function deleteLayout(store, id) {
    if (!/^[a-f0-9]{24}$/.test(id)) return json({ error: "Layout tidak ditemukan." }, 404);
    const key = `${META_PREFIX}${id}`;
    const layout = await store.get(key, { type: "json" });
    if (!layout) return json({ error: "Layout tidak ditemukan." }, 404);
    await store.delete(key);
    await store.delete(`${PNG_PREFIX}${id}`);
    return json({ deleted: id });
}

export default async request => {
    const url = new URL(request.url);

    if (request.method === "GET") {
        const store = getStore(STORE_NAME);
        const asset = url.searchParams.get("asset");
        if (asset) return getImage(store, asset);
        return json({ layouts: await listLayouts(store) });
    }
    if (request.method !== "POST") {
        return json({ error: "Method not allowed." }, 405, { Allow: "GET, POST" });
    }

    const origin = request.headers.get("origin");
    if (origin) {
        try {
            if (new URL(origin).origin !== url.origin) return json({ error: "Origin tidak diizinkan." }, 403);
        } catch {
            return json({ error: "Origin tidak diizinkan." }, 403);
        }
    }

    const parsed = await readJson(request);
    if (parsed.error) return parsed.error;
    const body = parsed.body;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return json({ error: "JSON request tidak valid." }, 400);
    }

    if (body.action === "logout") {
        return json({ ok: true }, 200, { "Set-Cookie": setSessionCookie(request, "", 0) });
    }

    const password = getAdminPassword();
    if (password.length < 16) {
        return json({ error: "Admin belum dikonfigurasi. Atur LAYOUTFRAME_ADMIN_PASSWORD minimal 16 karakter di environment Netlify." }, 503);
    }

    if (body.action === "session") {
        return hasAdminSession(request, password)
            ? json({ authenticated: true })
            : json({ error: "Silakan masuk terlebih dahulu." }, 401);
    }
    if (body.action === "login") {
        const provided = typeof body.password === "string" ? body.password : "";
        if (!secretMatches(provided, password)) return json({ error: "Password salah." }, 401);
        const expiresAt = Date.now() + SESSION_TTL_SECONDS * 1000;
        const token = createSessionToken(expiresAt, password);
        return json(
            { authenticated: true },
            200,
            { "Set-Cookie": setSessionCookie(request, token, SESSION_TTL_SECONDS) }
        );
    }

    if (!hasAdminSession(request, password)) {
        return json({ error: "Sesi admin tidak valid atau sudah berakhir. Silakan masuk kembali." }, 401);
    }

    const store = getStore(STORE_NAME);
    if (body.action === "create") return saveLayout(store, body);
    if (body.action === "delete") return deleteLayout(store, body.id);
    return json({ error: "Action tidak dikenal." }, 400);
};

export const config = { path: "/api/layoutframes" };
