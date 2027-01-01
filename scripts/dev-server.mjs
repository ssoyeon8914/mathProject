// 로컬 개발 서버: Cloudflare Pages(정적 out/ + functions)를 흉내 낸다. 추가 설치 불필요.
// 사용법: npm run build && npm run dev:pages  → http://127.0.0.1:8788
// - 시험 계정: tester(관리자) · minsu(일반) / local-dev-pass1 (이 서버 전용. 실제 계정과 무관)
// 화면만 고칠 때는 npm run dev(로그인 없이 기기 저장 모드)로 충분하다.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const OUT = path.join(ROOT, "out");
const PORT = Number(process.env.PORT || 8788);
const { onRequest } = await import(path.join(ROOT, "functions/_middleware.js"));
const { hashPassword } = await import(path.join(ROOT, "server/util.js"));

const MIME = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript",
  ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png",
  ".svg": "image/svg+xml", ".ico": "image/x-icon", ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8",
};

// Cloudflare Pages처럼 /quiz → out/quiz.html, / → out/index.html
function serveStatic(url) {
  let p = decodeURIComponent(new URL(url).pathname);
  const candidates = p.endsWith("/") ? [p + "index.html"] : [p, p + ".html", p + "/index.html"];
  for (const c of candidates) {
    const file = path.normalize(path.join(OUT, c));
    if (file.startsWith(OUT) && fs.existsSync(file) && fs.statSync(file).isFile()) {
      return new Response(fs.readFileSync(file), { headers: { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" } });
    }
  }
  const nf = path.join(OUT, "404.html");
  return new Response(fs.existsSync(nf) ? fs.readFileSync(nf) : "404", { status: 404, headers: { "Content-Type": MIME[".html"] } });
}

// public/_routes.json에서 뺀 경로는 Functions를 거치지 않는다
const routes = JSON.parse(fs.readFileSync(path.join(ROOT, "public/_routes.json"), "utf8"));
const excluded = (p) => routes.exclude.some((rule) => (rule.endsWith("/*") ? p.startsWith(rule.slice(0, -1)) : p === rule));

// 기록 저장소(KV) 흉내. 서버를 끄면 지워진다
const kv = new Map();
const kvMeta = new Map();
kv.set("account:minsu", JSON.stringify({ id: "minsu", note: "시험용", createdAt: new Date().toISOString(), hash: await hashPassword("local-dev-pass1") }));
kvMeta.set("account:minsu", { id: "minsu", note: encodeURIComponent("시험용"), createdAt: new Date().toISOString() });
const env = {
  PROGRESS: {
    get: async (key) => (kv.has(key) ? JSON.parse(kv.get(key)) : null),
    put: async (key, value, options) => {
      kv.set(key, value);
      kvMeta.set(key, options?.metadata);
    },
    delete: async (key) => void kv.delete(key),
    list: async ({ prefix }) => ({ keys: [...kv.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name, metadata: kvMeta.get(name) })) }),
  },
  SESSION_SECRET: "local-dev-session-secret",
  USERS: JSON.stringify({ tester: await hashPassword("local-dev-pass1") }),
};

http.createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const url = `http://127.0.0.1:${PORT}${req.url}`;
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) headers.set(k, Array.isArray(v) ? v.join(", ") : v);
  const request = new Request(url, { method: req.method, headers, body: ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks) });
  try {
    const r = excluded(new URL(url).pathname) ? serveStatic(url) : await onRequest({ request, env, next: () => serveStatic(url) });
    const out = {};
    r.headers.forEach((v, k) => (out[k] = v));
    // 로컬은 http라 Secure 쿠키가 저장되지 않으므로 개발 서버에서만 Secure를 뗀다
    if (out["set-cookie"]) out["set-cookie"] = out["set-cookie"].replace(/;\s*Secure/gi, "");
    res.writeHead(r.status, out);
    res.end(req.method === "HEAD" ? undefined : Buffer.from(await r.arrayBuffer()));
  } catch (e) {
    console.error(e);
    res.writeHead(500);
    res.end(String(e));
  }
}).listen(PORT, "127.0.0.1", () => console.log(`로컬 개발 서버: http://127.0.0.1:${PORT}  (관리자 tester · 일반 minsu / local-dev-pass1)`));
