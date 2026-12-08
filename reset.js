// /api/reset — halaman sederhana untuk mengosongkan seluruh papan (misalnya setelah gladi).
// Hanya aktif bila variabel lingkungan RESET_PASSWORD diisi di pengaturan Vercel.

const crypto = require("crypto");
const { isConfigured, runScript, readBody, RESET_SCRIPT } = require("./_redis");

function sameText(a, b) {
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function page(res, status, title, bodyHtml) {
  res.statusCode = status;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex");
  res.end(`<!DOCTYPE html>
<html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>${title}</title>
<style>
  body{margin:0;min-height:100vh;display:grid;place-items:center;padding:20px;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;background:#061226;color:#0f172a}
  .card{width:min(420px,100%);background:#fff;border-radius:16px;padding:24px;box-shadow:0 20px 50px rgba(0,0,0,.4)}
  h1{margin:0 0 8px;font-size:18px} p{margin:0 0 14px;font-size:14px;line-height:1.5;color:#475569}
  input{width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #cbd5e1;border-radius:10px;font-size:14px;margin-bottom:12px}
  button,a.btn{display:inline-block;border:0;border-radius:10px;padding:10px 16px;font-size:14px;font-weight:700;cursor:pointer;text-decoration:none}
  button{background:#e11d48;color:#fff;width:100%} a.btn{background:#1d4ed8;color:#fff}
  .err{color:#e11d48;font-weight:600}
</style></head><body><div class="card">${bodyHtml}</div></body></html>`);
}

function formHtml(message) {
  return `<h1>Kosongkan Papan Tanda Tangan</h1>
<p>Semua tanda tangan akan dihapus dari semua layar. Tindakan ini tidak bisa dibatalkan.</p>
${message ? `<p class="err">${message}</p>` : ""}
<form method="POST" action="/api/reset">
  <input type="password" name="password" placeholder="Password reset" autocomplete="current-password" required autofocus>
  <button type="submit">Kosongkan Semua Tanda Tangan</button>
</form>`;
}

module.exports = async function handler(req, res) {
  const expected = process.env.RESET_PASSWORD || "";

  if (!expected) {
    return page(res, 404, "Reset belum aktif",
      `<h1>Fitur reset belum aktif</h1><p>Tambahkan variabel <b>RESET_PASSWORD</b> di Vercel (Settings → Environment Variables), lalu Redeploy.</p>`);
  }
  if (!isConfigured()) {
    return page(res, 503, "Database belum terhubung",
      `<h1>Database belum terhubung</h1><p>Hubungkan Upstash Redis ke proyek ini di menu Storage Vercel, lalu Redeploy.</p>`);
  }

  if (req.method === "GET") {
    return page(res, 200, "Kosongkan Papan", formHtml(""));
  }

  if (req.method === "POST") {
    let body = await readBody(req);
    let password = "";
    if (typeof body === "string") {
      password = new URLSearchParams(body).get("password") || "";
    } else if (body && typeof body === "object") {
      password = String(body.password || "");
    }
    if (!sameText(password, expected)) {
      return page(res, 401, "Password salah", formHtml("Password salah."));
    }
    try {
      await runScript(RESET_SCRIPT, []);
    } catch (err) {
      console.error("reset error:", err && err.message);
      return page(res, 502, "Gagal", formHtml("Gagal menghubungi database. Coba lagi."));
    }
    return page(res, 200, "Papan dikosongkan",
      `<h1>Papan berhasil dikosongkan</h1><p>Semua layar yang sedang terbuka akan ikut kosong dalam beberapa detik.</p><a class="btn" href="/">Buka papan</a>`);
  }

  res.setHeader("Allow", "GET, POST");
  return page(res, 405, "Tidak didukung", `<h1>Metode tidak didukung</h1>`);
};
