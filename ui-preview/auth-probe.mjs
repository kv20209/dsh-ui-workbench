// 生成 DSH Web 鉴权 cookie（复用桌面版持久化 secret），验证能否访问 Web GUI 页面。
// 只读 ~/.dsh/.credentials.yaml 的 client-connection 记录，不改动任何宿主状态。
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import http from "node:http";

const HOME = path.join(os.homedir(), ".dsh");
const credFile = path.join(HOME, ".credentials.yaml");
const raw = fs.readFileSync(credFile, "utf8");

const m = raw.match(/client-connection\/browser-session:\s*\r?\n\s*kind:\s*grant\s*\r?\n\s*payload:\s*\r?\n\s*version:\s*1\s*\r?\n\s*secret:\s*([A-Za-z0-9_-]+)/);
if (!m) {
  console.error("secret not found in credentials file");
  process.exit(1);
}
const b64u = (b) => Buffer.from(b).toString("base64").replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
const unb64u = (s) => Buffer.from(s.replaceAll("-", "+").replaceAll("_", "/"), "base64");
const secret = unb64u(m[1]);
console.log("secret bytes", secret.length);

const host = process.argv[2] ?? (process.env.DSH_AUTH_HOST || "127.0.0.1:60661");
const authority = host;
const name = "dsh-auth-" + b64u(crypto.createHash("sha256").update(authority).digest());
const now = Date.now();
const payload = { version: 1, authority, issuedAt: now, expiresAt: now + 6 * 3600 * 1000 };
const body = b64u(Buffer.from(JSON.stringify(payload), "utf8"));
const sig = b64u(crypto.createHmac("sha256", secret).update(body).digest());
const value = `v1.${body}.${sig}`;
console.log("cookie name:", name);
console.log("cookie value length:", value.length);
fs.writeFileSync(path.join(import.meta.dirname, "auth-cookie.json"), JSON.stringify({ name, value, authority, url: "http://" + host + "/" }, null, 2));

function get(pathname, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: "127.0.0.1", port: Number((host.split(":")[1]) || 60661), path: pathname, method: "GET", headers }, (res) => {
      let data = "";
      res.setEncoding("utf8");
      res.on("data", (c) => (data += c));
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, data }));
    });
    req.on("error", reject);
    req.end();
  });
}

const noCookie = await get("/");
console.log("no cookie ->", noCookie.status, JSON.stringify(noCookie.data.slice(0, 80)));
const withCookie = await get("/", { cookie: `${name}=${value}` });
console.log("with cookie ->", withCookie.status, "bytes", withCookie.data.length);
console.log(withCookie.data.slice(0, 300).replace(/\s+/g, " "));
