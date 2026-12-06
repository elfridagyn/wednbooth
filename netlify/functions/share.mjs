import { getStore } from "@netlify/blobs";

const TTL_MS = 24 * 60 * 60 * 1000;
const ID_PATTERN = /^[a-z0-9]+-[a-f0-9]{20}$/;

const htmlResponse = (html, status = 200) =>
    new Response(html, {
        status,
        headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Robots-Tag": "noindex",
            "Vary": "User-Agent"
        }
    });

const shell = (body) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>wednbOOth | Download</title>
<style>
  *{box-sizing:border-box}

  body{
    margin:0;
    min-height:100dvh;
    display:grid;
    place-items:center;
    padding:20px;
    color:#33284d;
    font-family:system-ui,-apple-system,"Segoe UI",sans-serif;
    background:linear-gradient(135deg,#f6effe 0%,#e6dafb 50%,#d8e0fb 100%);
    overflow-x:hidden;
  }

  /* Blob lilac di belakang card supaya efek blur terlihat */
  body::before,
  body::after{
    content:"";
    position:fixed;
    z-index:-1;
    border-radius:50%;
    filter:blur(60px);
    opacity:.8;
  }
  body::before{
    width:260px;height:260px;
    top:-60px;left:-80px;
    background:#c4a8f0;
  }
  body::after{
    width:300px;height:300px;
    bottom:-90px;right:-100px;
    background:#e2b6f2;
  }

  /* Glass card lilac */
  .card{
    position:relative;
    width:100%;
    max-width:290px;
    padding:22px 16px 18px;
    text-align:center;
    border-radius:24px;
    background:linear-gradient(135deg,rgba(214,194,250,.55),rgba(236,226,252,.22));
    border:1px solid rgba(255,255,255,.65);
    box-shadow:
      0 8px 28px rgba(100,70,170,.26),
      inset 0 1px 0 rgba(255,255,255,.8);
    -webkit-backdrop-filter:blur(20px) saturate(170%);
    backdrop-filter:blur(20px) saturate(170%);
  }

  /* Logo */
  .logo{
    display:block;
    width:auto;
    max-width:110px;
    max-height:46px;
    margin:0 auto 8px;
    object-fit:contain;
  }

  h1{font-size:1.05rem;margin:0 0 3px}
  .subtitle{margin:0 0 12px;font-size:.78rem;opacity:.75}
  .desc{margin:0 0 14px;font-size:.76rem;line-height:1.45;opacity:.85}
  p{margin:0}

  /* Preview foto / GIF / video */
  .preview{
    display:block;
    max-width:100%;
    max-height:42dvh;
    margin:0 auto 12px;
    border-radius:12px;
    border:4px solid rgba(255,255,255,.85);
    box-shadow:0 5px 16px rgba(100,70,170,.2);
  }

  /* Tombol glass lilac */
  .btn{
    display:block;
    padding:11px;
    border-radius:999px;
    font-size:.85rem;
    background:rgba(178,150,232,.9);
    border:1px solid rgba(255,255,255,.7);
    color:#2a1f45;
    font-weight:700;
    text-decoration:none;
    box-shadow:0 4px 12px rgba(100,70,170,.3),inset 0 1px 0 rgba(255,255,255,.7);
    transition:background .2s ease,transform .2s ease;
  }
  .btn:hover{background:rgba(160,128,224,.95)}
  .btn:active{transform:scale(.97)}

  small{display:block;margin-top:10px;font-size:.68rem;opacity:.65;line-height:1.4}
  .desc + small{margin-top:0}

  @supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){
    .card{background:rgba(240,232,253,.92)}
  }
</style>
</head>
<body><main class="card">${body}</main></body>
</html>`;

const messagePage = (title, text, status) =>
    htmlResponse(shell(`<h1>${title}</h1><p class="desc">${text}</p>`), status);

export default async (req, context) => {
    const { id } = context.params;
    if (!ID_PATTERN.test(id)) {
        return messagePage("Not found", "This link is invalid.", 404);
    }

    const store = getStore("wednbooth-shares");
    const createdAt = parseInt(id.split("-")[0], 36);

    if (Date.now() - createdAt > TTL_MS) {
        await store.delete(id).catch(() => {});
        return messagePage(
            "Link expired",
            "Files are only available for 24 hours. Please create a new QR.",
            410
        );
    }

    const url = new URL(req.url);
    const isRaw = url.pathname.endsWith("/raw");

    if (isRaw) {
        const entry = await store.getWithMetadata(id, { type: "arrayBuffer" });
        if (!entry) {
            return messagePage("Not found", "File not found or already deleted.", 404);
        }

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
    if (!entry) {
        return messagePage("Not found", "File not found or already deleted.", 404);
    }

    const { type, filename } = entry.metadata;
    const raw = `/d/${id}/raw`;

    const isVideo = type.startsWith("video/");
    const isGif = type === "image/gif";
    const label = isVideo ? "live photo" : isGif ? "GIF" : "photo";

    // Deteksi iPhone / iPad / iPod dari User-Agent
    const ua = req.headers.get("user-agent") || "";
    const isIOS = /iPhone|iPad|iPod/i.test(ua);

    const preview = isVideo
        ? `<video class="preview" src="${raw}" autoplay loop muted playsinline controls></video>`
        : `<img class="preview" src="${raw}" alt="Your wednbOOth ${label}">`;

    // iOS + gambar (foto/GIF): tanpa tombol, pakai press & hold.
    // Video tidak bisa di-press & hold, jadi tombol tetap ditampilkan.
    const hideButton = isIOS && !isVideo;

    const button = hideButton
        ? ""
        : `<a class="btn" href="${raw}?dl=1" download="${filename}">Download</a>`;

    const note = hideButton
        ? `<small>Press &amp; hold the image, then choose "Save to Photos".</small>`
        : `<small>Your photos will be available for 24 hours.</small>`;

    return htmlResponse(shell(`
        <img class="logo" src="/LOGO.png" alt="wednbOOth">
        <h1>Your ${label} is ready! ♡</h1>
        <p class="subtitle">Your memories, beautifully captured</p>
        ${preview}
        <p class="desc">Your photobooth memories are ready to go! Save your ${label} and keep this little happiness with you</p>
        ${button}
        ${note}
    `));
};

export const config = { path: ["/d/:id", "/d/:id/raw"] };