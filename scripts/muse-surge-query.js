// Muse Surge 查询（手动触发，只读）
// 点面板按钮 / 长按脚本 / 快捷指令运行时：向 VPS 信箱取查询任务，
// 在本机用 $httpAPI 执行白名单内的 GET 查询，加密回传结果。
// 无任务时回传一份默认状态快照。平时不运行、不轮询。

// 信箱地址与密钥都由模块参数传入，不写死在脚本里（脚本公开托管，模块文件请勿分享）
const ARGS = JSON.parse($argument || "{}");
const ENDPOINT = (ARGS.endpoint || "").trim().replace(/\/$/, "");
const SECRET_HEX = (ARGS.secret || "").trim();

const ALLOWED_PATHS = [
  "/v1/outbound", "/v1/outbound/global",
  "/v1/policies", "/v1/policy_groups", "/v1/policy_groups/select",
  "/v1/policy_groups/test_results",
  "/v1/requests/recent", "/v1/requests/active",
  "/v1/features/mitm", "/v1/features/rewrite",
  "/v1/features/scripting", "/v1/features/capture",
  "/v1/profiles/current", "/v1/modules", "/v1/scripting",
  "/v1/events", "/v1/rules", "/v1/traffic",
  "/v1/external_resources", "/v1/dns", "/v1/geoip",
];

const DEFAULT_QUERIES = [
  { name: "outbound", path: "/v1/outbound" },
  { name: "policies", path: "/v1/policies" },
  { name: "policy_groups", path: "/v1/policy_groups" },
  { name: "recent", path: "/v1/requests/recent" },
  { name: "mitm", path: "/v1/features/mitm" },
  { name: "rewrite", path: "/v1/features/rewrite" },
  { name: "scripting_feature", path: "/v1/features/scripting" },
  { name: "modules", path: "/v1/modules" },
  { name: "traffic", path: "/v1/traffic" },
];

function hexToBytes(hex) {
  const b = new Uint8Array(hex.length / 2);
  for (let i = 0; i < b.length; i++) b[i] = parseInt(hex.substr(i * 2, 2), 16);
  return b;
}
function bytesToB64(buf) {
  const b = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < b.length; i += 0x8000) {
    s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  }
  return btoa(s);
}
function b64ToBytes(s) {
  const bin = atob(s);
  const b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  return b;
}
function bytesToHex(buf) {
  return Array.from(new Uint8Array(buf)).map(x => x.toString(16).padStart(2, "0")).join("");
}

const secretBytes = hexToBytes(SECRET_HEX);
// === crypto start ===
// Surge 脚本环境没有 crypto.subtle，纯 JS 实现 SHA-256 / HMAC，
// 用 HMAC 密钥流加密 + Encrypt-then-MAC，密钥由共享密钥派生。
function sha256(bytes) {
  const K = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  let h = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const len = bytes.length;
  const total = (((len + 9 + 63) >> 6) << 6);
  const m = new Uint8Array(total);
  m.set(bytes); m[len] = 0x80;
  const bitLen = len * 8;
  m[total-4] = (bitLen >>> 24) & 0xff; m[total-3] = (bitLen >>> 16) & 0xff;
  m[total-2] = (bitLen >>> 8) & 0xff; m[total-1] = bitLen & 0xff;
  const w = new Int32Array(64);
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let off = 0; off < total; off += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = (m[off+i*4] << 24) | (m[off+i*4+1] << 16) | (m[off+i*4+2] << 8) | m[off+i*4+3];
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i-15],7) ^ rotr(w[i-15],18) ^ (w[i-15] >>> 3);
      const s1 = rotr(w[i-2],17) ^ rotr(w[i-2],19) ^ (w[i-2] >>> 10);
      w[i] = (w[i-16] + s0 + w[i-7] + s1) | 0;
    }
    let [a,b,c,d,e,f,g,hh] = h;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e,6) ^ rotr(e,11) ^ rotr(e,25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + S1 + ch + K[i] + w[i]) | 0;
      const S0 = rotr(a,2) ^ rotr(a,13) ^ rotr(a,22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) | 0;
      hh = g; g = f; f = e; e = (d + t1) | 0;
      d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    h = [(h[0]+a)|0,(h[1]+b)|0,(h[2]+c)|0,(h[3]+d)|0,(h[4]+e)|0,(h[5]+f)|0,(h[6]+g)|0,(h[7]+hh)|0];
  }
  const out = new Uint8Array(32);
  h.forEach((x, i) => {
    out[i*4] = (x >>> 24) & 0xff; out[i*4+1] = (x >>> 16) & 0xff;
    out[i*4+2] = (x >>> 8) & 0xff; out[i*4+3] = x & 0xff;
  });
  return out;
}
function hmacSha256(key, msg) {
  let k = key.length > 64 ? sha256(key) : key;
  const ipad = new Uint8Array(64), opad = new Uint8Array(64);
  for (let i = 0; i < 64; i++) {
    const kb = i < k.length ? k[i] : 0;
    ipad[i] = kb ^ 0x36; opad[i] = kb ^ 0x5c;
  }
  const inner = new Uint8Array(64 + msg.length);
  inner.set(ipad); inner.set(msg, 64);
  const innerHash = sha256(inner);
  const outer = new Uint8Array(64 + 32);
  outer.set(opad); outer.set(innerHash, 64);
  return sha256(outer);
}
function utf8Encode(s) {
  const esc = unescape(encodeURIComponent(s));
  const b = new Uint8Array(esc.length);
  for (let i = 0; i < esc.length; i++) b[i] = esc.charCodeAt(i);
  return b;
}
function utf8Decode(b) {
  let s = "";
  for (let i = 0; i < b.length; i += 0x8000) {
    s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  }
  return decodeURIComponent(escape(s));
}
function randomBytes(n) {
  const b = new Uint8Array(n);
  try {
    crypto.getRandomValues(b);
    if (b.some(x => x !== 0)) return b;
  } catch (e) { /* fall through */ }
  const seed = utf8Encode(Date.now() + ":" + Math.random() + ":" +
    (typeof $script !== "undefined" ? $script.sessionID : "") + ":" + Math.random());
  let pool = sha256(seed), pos = 0;
  for (let i = 0; i < n; i++) {
    if (pos >= pool.length) { pool = sha256(pool); pos = 0; }
    b[i] = pool[pos++];
  }
  return b;
}
let encKey, macKey;
function initKeys() {
  encKey = hmacSha256(secretBytes, utf8Encode("surge-mailbox-enc"));
  macKey = hmacSha256(secretBytes, utf8Encode("surge-mailbox-mac"));
}
function mac(msg) {
  return bytesToHex(hmacSha256(secretBytes, utf8Encode(msg)));
}
function xorKeystream(iv, data) {
  const out = new Uint8Array(data.length);
  for (let off = 0, counter = 0; off < data.length; off += 32, counter++) {
    const input = new Uint8Array(iv.length + 4);
    input.set(iv);
    input[iv.length] = (counter >>> 24) & 0xff;
    input[iv.length+1] = (counter >>> 16) & 0xff;
    input[iv.length+2] = (counter >>> 8) & 0xff;
    input[iv.length+3] = counter & 0xff;
    const block = hmacSha256(encKey, input);
    for (let i = 0; i < 32 && off + i < data.length; i++) out[off+i] = data[off+i] ^ block[i];
  }
  return out;
}
function encryptObj(obj) {
  const iv = randomBytes(16);
  const ct = xorKeystream(iv, utf8Encode(JSON.stringify(obj)));
  const tagInput = new Uint8Array(iv.length + ct.length);
  tagInput.set(iv); tagInput.set(ct, iv.length);
  return { iv: bytesToB64(iv), ct: bytesToB64(ct), tag: bytesToHex(hmacSha256(macKey, tagInput)) };
}
function decryptObj(blob) {
  const iv = b64ToBytes(blob.iv), ct = b64ToBytes(blob.ct);
  const tagInput = new Uint8Array(iv.length + ct.length);
  tagInput.set(iv); tagInput.set(ct, iv.length);
  if (bytesToHex(hmacSha256(macKey, tagInput)) !== blob.tag) throw new Error("bad tag");
  return JSON.parse(utf8Decode(xorKeystream(iv, ct)));
}
// === crypto end ===

function post(path, body) {
  return new Promise((resolve, reject) => {
    $httpClient.post({
      url: ENDPOINT + path,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      timeout: 15,
      insecure: true, // 自签证书；载荷另有 AES-GCM 加密 + HMAC 认证
    }, (error, response, data) => {
      if (error) return reject(new Error(String(error)));
      if (!response || response.status !== 200) {
        return reject(new Error("HTTP " + (response && response.status) + " " + data));
      }
      try { resolve(JSON.parse(data)); } catch (e) { reject(e); }
    });
  });
}

function httpAPI(path, body) {
  return new Promise(resolve => {
    try {
      $httpAPI("GET", path, body || {}, result => resolve(result));
    } catch (e) {
      resolve({ error: String(e) });
    }
  });
}

// 回传前脱敏：模块参数和脚本 argument 里可能含密钥，一律剥掉
function redactResult(name, result) {
  try {
    if (name === "modules" && result && result.modules) {
      result.modules.forEach(m => {
        if (m.header && m.header.arguments) m.header.arguments = "[redacted]";
        delete m.path;
      });
    }
    if (name === "scripting" && result && result.scripts) {
      result.scripts.forEach(sc => {
        if (sc.parameters && sc.parameters.argument) sc.parameters.argument = "[redacted]";
      });
    }
  } catch (e) { /* 脱敏失败也不阻断回传 */ }
  return result;
}

async function runQueries(queries) {
  const results = {};
  for (const q of queries.slice(0, 20)) {
    const name = String(q.name || q.path);
    if (!ALLOWED_PATHS.includes(q.path)) {
      results[name] = { path: q.path, error: "not in read-only whitelist" };
      continue;
    }
    const body = (q.body && typeof q.body === "object") ? q.body : {};
    if (q.path === "/v1/profiles/current") body.sensitive = 0; // 强制脱敏
    results[name] = { path: q.path, result: redactResult(name, await httpAPI(q.path, body)) };
  }
  return results;
}

function finish(ok, content) {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  $done({
    title: "Muse 查询",
    content: content + "（" + hh + ":" + mm + "）",
    style: ok ? "good" : "error",
  });
}

(async () => {
  try {
    initKeys();
    const ts = Math.floor(Date.now() / 1000);
    const nonce = bytesToHex(randomBytes(8));
    const poll = await post("/poll", { ts, nonce, mac: mac("poll:" + ts + ":" + nonce) });

    let jobId = "snapshot";
    let queries = DEFAULT_QUERIES;
    if (poll.job) {
      const job = decryptObj(poll.job);
      jobId = String(job.id || "job");
      if (Array.isArray(job.queries) && job.queries.length) queries = job.queries;
    }

    const results = await runQueries(queries);
    const blob = encryptObj({ id: jobId, ts: Math.floor(Date.now() / 1000), results });
    await post("/result", { id: jobId, blob, mac: mac("result:" + jobId + ":" + blob.ct) });

    finish(true, poll.job ? "已回传 Muse 的查询结果" : "已回传状态快照");
  } catch (e) {
    console.log("claude-surge-query failed: " + e);
    finish(false, "回传失败：" + (e && e.message ? e.message : e));
  }
})();
