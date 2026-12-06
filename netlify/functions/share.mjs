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
    width:280px;height:280px;
    top:-60px;left:-80px;
    background:#c4a8f0;
  }
  body::after{
    width:320px;height:320px;
    bottom:-90px;right:-100px;
    background:#e2b6f2;
  }

  /* Glass card lilac */
  .card{
    position:relative;
    width:100%;
    max-width:360px;
    padding:28px 20px 22px;
    text-align:center;
    border-radius:28px;
    background:linear-gradient(135deg,rgba(214,194,250,.55),rgba(236,226,252,.22));
    border:1px solid rgba(255,255,255,.65);
    box-shadow:
      0 8px 32px rgba(100,70,170,.28),
      inset 0 1px 0 rgba(255,255,255,.8);
    -webkit-backdrop-filter:blur(20px) saturate(170%);
    backdrop-filter:blur(20px) saturate(170%);
  }

  h1{font-size:1.3rem;margin:0 0 4px}
  .subtitle{margin:0 0 16px;font-size:.9rem;opacity:.75}
  .desc{margin:0 0 18px;font-size:.88rem;line-height:1.5;opacity:.85}
  p{margin:0}

  img,video{
    display:block;
    max-width:100%;
    max-height:60dvh;
    margin:0 auto 16px;
    border-radius:16px;
    border:6px solid rgba(255,255,255,.85);
    box-shadow:0 6px 20px rgba(100,70,170,.2);
  }

  /* Tombol glass lilac */
  .btn{
    display:block;
    padding:14px;
    border-radius:999px;
    background:rgba(178,150,232,.9);
    border:1px solid rgba(255,255,255,.7);
    color:#2a1f45;
    font-weight:700;
    text-decoration:none;
    box-shadow:0 4px 14px rgba(100,70,170,.3),inset 0 1px 0 rgba(255,255,255,.7);
    transition:background .2s ease,transform .2s ease;
  }
  .btn:hover{background:rgba(160,128,224,.95)}
  .btn:active{transform:scale(.97)}

  small{display:block;margin-top:12px;opacity:.65;line-height:1.4}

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
    const preview = type.startsWith("video/")
        ? `<video src="${raw}" autoplay loop muted playsinline controls></video>`
        : `<img src="${raw}" alt="Your wednbOOth result">`;

    return htmlResponse(shell(`
        <h1>Your photo is ready! ♡</h1>
        <p class="subtitle">Your memories, beautifully captured</p>
        ${preview}
        <p class="desc">Your photobooth memories are ready to go! Save your photo and keep this little happiness with you</p>
        <a class="btn" href="${raw}?dl=1" download="${filename}">Download</a>
        <small>On iPhone: press &amp; hold the image, then choose "Save to Photos".</small>
    `));
};

export const config = { path: ["/d/:id", "/d/:id/raw"] };