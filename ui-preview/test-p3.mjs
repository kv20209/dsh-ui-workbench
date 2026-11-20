import fs from 'node:fs'
import path from 'node:path'
const HERE = import.meta.dirname
const BASE = 'http://127.0.0.1:56118/'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const auth = JSON.parse(fs.readFileSync(path.join(HERE, 'auth-cookie.json'), 'utf8'))
const r0 = await fetch('http://127.0.0.1:9422/json/new?about:blank', { method: 'PUT' })
const t = await r0.json()
const ws = new WebSocket(t.webSocketDebuggerUrl)
let id = 0
const pend = new Map()
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p[1](new Error(JSON.stringify(m.error))) : p[0](m.result) } })
await new Promise((res) => ws.addEventListener('open', res))
const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pend.set(mid, [res, rej]); ws.send(JSON.stringify({ id: mid, method, params })) })
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 400)); return r.result.value }
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })
await send('Page.navigate', { url: BASE }); await sleep(9000)
await ev(`(() => { const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el) => /^(继续|知道了)$/.test((el.textContent||'').trim())); if (b) b.click(); return 1 })()`)
await sleep(600)
await ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); if (leaf) (leaf.closest('button')||leaf).click(); return 1 })()`)
await sleep(2200)
const shot = async (n) => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(HERE, 'shots', n), Buffer.from(s.data, 'base64')); console.log('saved', n) }

await ev(`(() => { const b = Array.from(document.querySelectorAll('.uis-top .uis-btn')).find((x)=>x.textContent.trim()==='导出包'); if (b) b.click(); return !!b })()`)
await sleep(1500)
console.log('modal', await ev(`(() => { const m = document.querySelector('.uis-mcard'); if (!m) return null; const inp = m.querySelector('input'); return { title: m.querySelector('h3').textContent, dir: inp ? inp.value : null } })()`))
await shot('21-app-p3-export-dialog.png')

const clicked = await ev(`(() => { const m = document.querySelector('.uis-mcard'); if (!m) return false; const b = Array.from(m.querySelectorAll('.uis-btn')).find((x)=>x.textContent.trim()==='开始导出'); if (!b) return false; b.click(); return true })()`)
console.log('clicked export', clicked)
for (let i = 0; i < 20; i++) {
  await sleep(1500)
  const msg = await ev(`(() => { const m = document.querySelector('.uis-mcard'); if (!m) return null; const el = m.querySelector('.msg'); return el ? el.textContent : null })()`)
  if (msg && (/成功|失败/.test(msg))) { console.log('msg', msg); break }
  if (i === 19) console.log('msg timeout')
}
await shot('22-app-p3-export-done.png')
ws.close()
