// Penghubung ke Upstash Redis lewat REST API (tanpa paket npm).
// File berawalan "_" tidak dijadikan endpoint oleh Vercel.

const PREFIX = "amv2027";
const KEYS = [`${PREFIX}:ver`, `${PREFIX}:sigs`, `${PREFIX}:stamps`];

// Ambil kredensial dari variabel lingkungan yang dibuat otomatis oleh integrasi Upstash di Vercel.
// Mendukung nama standar (KV_REST_API_*, UPSTASH_REDIS_REST_*) maupun nama dengan awalan khusus.
function findCredentials() {
  const env = process.env;
  const pairs = [
    ["KV_REST_API_URL", "KV_REST_API_TOKEN"],
    ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"]
  ];
  for (const [u, t] of pairs) {
    if (env[u] && env[t]) return { url: env[u], token: env[t] };
  }
  for (const name of Object.keys(env)) {
    for (const [u, t] of pairs) {
      if (name.endsWith(u)) {
        const prefix = name.slice(0, -u.length);
        if (env[name] && env[prefix + t]) return { url: env[name], token: env[prefix + t] };
      }
    }
  }
  return null;
}

function isConfigured() {
  return findCredentials() !== null;
}

async function command(args) {
  const creds = findCredentials();
  if (!creds) throw new Error("storage-not-configured");
  const res = await fetch(creds.url.replace(/\/+$/, ""), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${creds.token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(args)
  });
  let data = {};
  try { data = await res.json(); } catch (_) {}
  if (!res.ok || data.error) {
    throw new Error(data.error || `Redis HTTP ${res.status}`);
  }
  return data.result;
}

function runScript(script, args) {
  return command(["EVAL", script, String(KEYS.length), ...KEYS, ...args.map(String)]);
}

// Ambil semua perubahan setelah versi "since". Hasil: [versi, key1, img1, key2, img2, ...]
// img kosong ("") berarti tanda tangan di slot itu dihapus.
const READ_SCRIPT = `
local v = tonumber(redis.call('GET', KEYS[1]) or '0')
local since = tonumber(ARGV[1]) or 0
local out = {v}
if v == since then return out end
local stamps = redis.call('HGETALL', KEYS[3])
for i = 1, #stamps, 2 do
  if tonumber(stamps[i + 1]) > since then
    out[#out + 1] = stamps[i]
    out[#out + 1] = redis.call('HGET', KEYS[2], stamps[i]) or ''
  end
end
return out
`;

// Simpan (atau hapus bila gambar kosong) satu tanda tangan, lalu naikkan versi.
// ARGV[3] = '0' berarti jangan menimpa tanda tangan yang sudah ada (hasil -1).
const WRITE_SCRIPT = `
if ARGV[3] == '0' and ARGV[2] ~= '' and redis.call('HEXISTS', KEYS[2], ARGV[1]) == 1 then
  return -1
end
local v = redis.call('INCR', KEYS[1])
if ARGV[2] == '' then
  redis.call('HDEL', KEYS[2], ARGV[1])
else
  redis.call('HSET', KEYS[2], ARGV[1], ARGV[2])
end
redis.call('HSET', KEYS[3], ARGV[1], v)
return v
`;

// Kosongkan semua tanda tangan; setiap layar yang terbuka ikut menjadi kosong.
const RESET_SCRIPT = `
local v = redis.call('INCR', KEYS[1])
local ks = redis.call('HKEYS', KEYS[2])
for _, k in ipairs(ks) do redis.call('HSET', KEYS[3], k, v) end
redis.call('DEL', KEYS[2])
return v
`;

async function readBody(req) {
  if (req.body !== undefined && req.body !== null) {
    if (Buffer.isBuffer(req.body)) return req.body.toString("utf8");
    return req.body;
  }
  return await new Promise((resolve, reject) => {
    let data = "";
    req.setEncoding("utf8");
    req.on("data", (chunk) => { data += chunk; });
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(payload));
}

module.exports = {
  isConfigured,
  runScript,
  readBody,
  sendJson,
  READ_SCRIPT,
  WRITE_SCRIPT,
  RESET_SCRIPT
};
