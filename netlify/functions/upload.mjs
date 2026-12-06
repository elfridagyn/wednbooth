import { getStore } from "@netlify/blobs";

const MAX_BYTES = 5 * 1024 * 1024;      // batas aman payload Netlify Functions (6 MB)
const TTL_MS = 24 * 60 * 60 * 1000;     // file dihapus setelah 24 jam
const ALLOWED = {
    "image/jpeg": "jpg",
    "image/gif": "gif",
    "video/mp4": "mp4",
    "video/webm": "webm"
};

const json = (body, status = 200) =>
    new Response(JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
    });

// Hapus file yang sudah kedaluwarsa (timestamp ada di awal key)
async function cleanupExpired(store) {
    const { blobs } = await store.list();
    const now = Date.now();
    await Promise.all(
        blobs
            .filter(({ key }) => now - parseInt(key.split("-")[0], 36) > TTL_MS)
            .map(({ key }) => store.delete(key))
    );
}

export default async (req) => {
    if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

    const type = (req.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    const ext = ALLOWED[type];
    if (!ext) return json({ error: "Tipe file tidak didukung." }, 415);

    const data = await req.arrayBuffer();
    if (!data.byteLength) return json({ error: "File kosong." }, 400);
    if (data.byteLength > MAX_BYTES) return json({ error: "File terlalu besar (maks 5 MB)." }, 413);

    const store = getStore("wednbooth-shares");
    await cleanupExpired(store).catch(error => console.warn("Cleanup gagal:", error));

    const random = Array.from(crypto.getRandomValues(new Uint8Array(10)), byte =>
        byte.toString(16).padStart(2, "0")
    ).join("");
    const id = `${Date.now().toString(36)}-${random}`;

    await store.set(id, data, {
        metadata: { type, filename: `wednbooth.${ext}`, createdAt: Date.now() }
    });

    const origin = new URL(req.url).origin;
    return json({ id, url: `${origin}/d/${id}`, expiresInHours: 24 });
};

export const config = { path: "/api/upload" };