import { getStore } from "@netlify/blobs";

const TTL_MS = 24 * 60 * 60 * 1000;
const ID_PATTERN = /^[a-z0-9]+-[a-f0-9]{20}$/;

const htmlResponse = (html, status = 200) =>
    new Response(html, {
        status,
        headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Robots-Tag": "noindex"
        }
    });

const shell = (body) => `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>wednbOOth | Download</title>
<style>
  body{margin:0;min-height:100dvh;display:grid;place-items:center;background:#fdeef1;
       font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#2f2a2c;padding:20px;box-sizing:border-box}
  .card{background:#fff;border-radius:24px;padding:20px;max-width:360px;width:100%;text-align:center;
        box-shadow:0 12px 40px rgba(243,182,193,.5)}
  h1{font-size:1.2rem;margin:0 0 14px}
  img,video{max-width:100%;max-height:60dvh;border-radius:12px;display:block;margin:0 auto 16px}
  .btn{display:block;padding:14px;border-radius:999px;background:#f3b6c1;color:#2f2a2c;
       font-weight:700;text-decoration:none}
  small{display:block;margin-top:12px;opacity:.65;line-height:1.4}
</style>
</head>
<body><main class="card">${body}</main></body>
</html>`;

const messagePage = (title, text, status) =>
    htmlResponse(shell(`<h1>${title}</h1><p>${text}</p>`), status);

export default async (req, context) => {
    const { id } = context.params;
    if (!ID_PATTERN.test(id)) {
        return messagePage("Tidak ditemukan", "Tautan ini tidak valid.", 404);
    }

    const store = getStore("wednbooth-shares");
    const createdAt = parseInt(id.split("-")[0], 36);

    if (Date.now() - createdAt > TTL_MS) {
        await store.delete(id).catch(() => {});
        return messagePage("Tautan kedaluwarsa", "File hanya tersedia selama 24 jam. Silakan buat QR baru.", 410);
    }

    const url = new URL(req.url);
    const isRaw = url.pathname.endsWith("/raw");

    if (isRaw) {
        const entry = await store.getWithMetadata(id, { type: "arrayBuffer" });
        if (!entry) return messagePage("Tidak ditemukan", "File tidak ada atau sudah dihapus.", 404);

        const { data, metadata } = entry;
        const disposition = url.searchParams.has("dl") ? "attachment" : "inline";
        return new Response(data, {
            headers: {
                "Content-Type": metadata.type,
                "Content-Disposition": `${disposition}; filename="${metadata.filename}"`,
                "Cache-Control": "private, max-age=3600",
                "X-Content-Type-Options": "nosniff"
            }
        });
    }

    const entry = await store.getMetadata(id);
    if (!entry) return messagePage("Tidak ditemukan", "File tidak ada atau sudah dihapus.", 404);

    const { type, filename } = entry.metadata;
    const raw = `/d/${id}/raw`;
    const preview = type.startsWith("video/")
        ? `<video src="${raw}" autoplay loop muted playsinline controls></video>`
        : `<img src="${raw}" alt="Hasil wednbOOth">`;

    return htmlResponse(shell(`
        <h1>Hasil fotomu sudah siap ♡</h1>
        ${preview}
        <a class="btn" href="${raw}?dl=1" download="${filename}">Download</a>
        <small>Di iPhone: tekan &amp; tahan gambar, lalu pilih "Simpan ke Foto".<br>File tersedia 24 jam.</small>
    `));
};

export const config = { path: ["/d/:id", "/d/:id/raw"] };