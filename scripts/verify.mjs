#!/usr/bin/env node
/**
 * 统一验收脚本（P1-b）
 *
 *   node scripts/verify.mjs                     # 只跑静态检查
 *   node scripts/verify.mjs --live              # 额外检查宿主半边（默认端口 60661）
 *   node scripts/verify.mjs --live --port 59020
 *
 * 每个项目用 scripts/verify.json 声明：markers（client.js 必含标记）、routes（index.js 必注册路由）、live（探活请求路径）。
 * 任何 FAIL 退出码为 1。
 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const live = args.includes('--live')
const portIdx = args.indexOf('--port')
const port = portIdx >= 0 ? Number(args[portIdx + 1]) : 60661

const cfgPath = path.join(root, 'scripts', 'verify.json')
const cfg = fs.existsSync(cfgPath)
  ? JSON.parse(fs.readFileSync(cfgPath, 'utf8').replace(/^\uFEFF/, ''))
  : { markers: ['__ModuleLoader__'], routes: [], live: null }

const pluginDir = fs.existsSync(path.join(root, 'plugin')) ? path.join(root, 'plugin') : root
const client = path.join(pluginDir, 'client.js')
const host = path.join(pluginDir, 'index.js')

const results = []
const ok = (name, detail = '') => results.push({ name, pass: true, detail })
const bad = (name, detail = '') => results.push({ name, pass: false, detail })

function checkStatic() {
  for (const [label, p] of [
    ['client.js', client],
    ['index.js', host],
  ]) {
    if (fs.existsSync(p)) ok(`文件存在 ${label}`, `${(fs.statSync(p).size / 1024).toFixed(1)} KB`)
    else bad(`文件存在 ${label}`, p)
  }
  if (!fs.existsSync(client) || !fs.existsSync(host)) return

  const c = fs.readFileSync(client, 'utf8')
  for (const m of cfg.markers || []) {
    if (c.includes(m)) ok(`client.js 含标记 ${m}`)
    else bad(`client.js 含标记 ${m}`)
  }

  const h = fs.readFileSync(host, 'utf8')
  if (/export const inject\s*=\s*\[[^\]]*['"]webServer['"]/.test(h)) ok('宿主 inject 含 webServer')
  else bad('宿主 inject 含 webServer')

  for (const r of cfg.routes || []) {
    if (h.includes(r)) ok(`路由已注册 ${r}`)
    else bad(`路由已注册 ${r}`)
  }
}

function b64url(buf) {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function authCookie(authority) {
  const cred = path.join(process.env.USERPROFILE || process.env.HOME || '', '.dsh', '.credentials.yaml')
  if (!fs.existsSync(cred)) return null
  const text = fs.readFileSync(cred, 'utf8')
  const at = text.indexOf('client-connection/browser-session:')
  if (at < 0) return null
  const m = text.slice(at, at + 600).match(/secret:\s*([A-Za-z0-9_\-=+/]+)/)
  if (!m) return null
  const secret = Buffer.from(m[1].trim(), 'base64')
  const name = 'dsh-auth-' + b64url(crypto.createHash('sha256').update(authority).digest())
  const now = Date.now()
  const body = b64url(JSON.stringify({ version: 1, authority, issuedAt: now, expiresAt: now + 300000 }))
  const sig = b64url(crypto.createHmac('sha256', secret).update(body).digest())
  return `${name}=v1.${body}.${sig}`
}

async function checkLive() {
  if (!cfg.live) {
    ok('跳过在线检查（verify.json 未配置 live）')
    return
  }
  const authority = `127.0.0.1:${port}`
  const cookie = authCookie(authority)
  if (!cookie) {
    bad('读取 DSH 凭据', '未找到 ~/.dsh/.credentials.yaml 或 secret')
    return
  }
  ok('读取 DSH 凭据')

  let res
  try {
    res = await fetch(`http://${authority}${cfg.live}`, {
      headers: { cookie },
      signal: AbortSignal.timeout(5000),
    })
  } catch (e) {
    bad(`宿主在线 ${cfg.live}`, String((e && e.message) || e))
    return
  }
  if (res.status === 200) ok(`宿主在线 ${cfg.live}`, `HTTP 200, ${res.headers.get('content-type') || ''}`)
  else if (res.status === 401) bad(`宿主在线 ${cfg.live}`, '401：cookie 签名或端口不正确')
  else if (res.status === 404 && cfg.liveOptional) ok(`宿主在线 ${cfg.live}`, '404：插件当前未启用（可选检查）')
  else bad(`宿主在线 ${cfg.live}`, `HTTP ${res.status}`)
}

checkStatic()
if (live) await checkLive()

const failed = results.filter((r) => !r.pass)
for (const r of results) console.log(`${r.pass ? 'PASS' : 'FAIL'}  ${r.name}${r.detail ? '  —  ' + r.detail : ''}`)
console.log(`\n${results.length - failed.length}/${results.length} 通过${live ? '' : '（静态）'}`)
process.exit(failed.length ? 1 : 0)
