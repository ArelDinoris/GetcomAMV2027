// GET  /api/board?since=<versi>   → perubahan tanda tangan sejak versi tersebut
// POST /api/board  {key, image}    → simpan tanda tangan (image = null untuk menghapus)

const {
  isConfigured,
  runScript,
  readBody,
  sendJson,
  READ_SCRIPT,
  WRITE_SCRIPT
} = require("./_redis");

const KEY_PATTERN = /^\d{1,2}-\d{1,2}$/;
const IMAGE_PREFIX = "data:image/png;base64,";
const MAX_IMAGE_LENGTH = 700000;

module.exports = async function handler(req, res) {
  if (!isConfigured()) {
    return sendJson(res, 503, { error: "storage-not-configured" });
  }

  try {
    if (req.method === "GET") {
      const url = new URL(req.url, "http://localhost");
      const since = Math.max(0, parseInt(url.searchParams.get("since") || "0", 10) || 0);
      const out = await runScript(READ_SCRIPT, [since]);
      const changes = {};
      for (let i = 1; i < out.length; i += 2) {
        changes[out[i]] = out[i + 1] || null;
      }
      return sendJson(res, 200, { v: Number(out[0]) || 0, changes });
    }

    if (req.method === "POST") {
      let body = await readBody(req);
      if (typeof body === "string") {
        try { body = JSON.parse(body || "{}"); } catch (_) { body = {}; }
      }
      const key = String((body && body.key) || "");
      if (!KEY_PATTERN.test(key)) {
        return sendJson(res, 400, { error: "invalid-key" });
      }
      const image = body.image ? String(body.image) : "";
      if (image) {
        const payload = image.slice(IMAGE_PREFIX.length);
        if (
          !image.startsWith(IMAGE_PREFIX) ||
          image.length > MAX_IMAGE_LENGTH ||
          !/^[A-Za-z0-9+/]+=*$/.test(payload)
        ) {
          return sendJson(res, 400, { error: "invalid-image" });
        }
      }
      const overwrite = body.overwrite === false ? "0" : "1";
      const v = Number(await runScript(WRITE_SCRIPT, [key, image, overwrite]));
      if (v === -1) {
        return sendJson(res, 409, { error: "already-signed" });
      }
      return sendJson(res, 200, { v: v || 0 });
    }

    res.setHeader("Allow", "GET, POST");
    return sendJson(res, 405, { error: "method-not-allowed" });
  } catch (err) {
    console.error("board error:", err && err.message);
    return sendJson(res, 502, { error: "storage-error" });
  }
};
