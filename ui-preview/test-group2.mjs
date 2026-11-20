import fs from 'node:fs'
import http from 'node:http'

const BASE = 'http://127.0.0.1:60661'
const EXPORT_DIR = 'C:\\Users\\Administrator\\Desktop\\dsh-ui-studio-导出'
const OUT = 'ui-preview/shots'
const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))
const ck = Array.isArray(cookie) ? cookie : cookie.cookies || [cookie]
const getJSON = (u) => new Promise((res, rej) => {
  http.get(u, (r) => { let b = ''; r.on('data', (c) => (b += c)); r.on('end', () => { try { res(JSON.parse(b)) } catch { rej(new Error('bad ' + b.slice(0, 40))) } }) }).on('error', rej)
})
const list = await getJSON('http://127.0.0.1:9422/json/list')
const page = list.find((t) => t.type === 'page' && String(t.url).includes('60661'))
if (!page) throw new Error('no page')
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((r) => (ws.readyState === 1 ? r() : ws.addEventListener('open', r)))
let id = 0
const pend = new Map()
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) } })
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })) })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const ev = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })
  if (r.result && r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 160))
  return r.result && r.result.result ? r.result.result.value : undefined
}
const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true })
  fs.writeFileSync(`${OUT}/${name}`, Buffer.from(r.result.data, 'base64'))
  console.log('saved', name)
}
const clickCenter = async (sel) => {
  const b = await ev(`(function(){var e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;var r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`)
  if (!b) throw new Error('no el ' + sel)
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: b.x, y: b.y, button: 'left', clickCount: 1 })
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: b.x, y: b.y, button: 'left', clickCount: 1 })
  return b
}
const clickExact = async (text) => {
  const b = await ev(`(function(){var all=[].slice.call(document.querySelectorAll('button,div,span,a'));var t=all.filter(function(e){return e.children.length===0 && e.textContent.trim()===${JSON.stringify(text)}});var e=t[t.length-1];if(!e)return null;var r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`)
  if (b) {
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: b.x, y: b.y, button: 'left', clickCount: 1 })
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: b.x, y: b.y, button: 'left', clickCount: 1 })
  }
  return b ? 'ok' : 'no'
}
const openPanel = async () => { await ev("document.querySelectorAll('button').forEach(function(b){if(b.textContent.trim()==='UI 工作台')b.click()})"); await sleep(2600) }
const nav = async (url) => { await send('Page.navigate', { url }); await sleep(3000) }

await send('Page.enable'); await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
for (const c of (await send('Network.getAllCookies')).result.cookies || []) await send('Network.deleteCookies', { name: c.name, domain: c.domain, path: c.path })
for (const c of ck) await send('Network.setCookie', { name: c.name, value: c.value, domain: '127.0.0.1', path: '/' })

await nav(BASE + '/')
await ev("localStorage.removeItem('dsh-ui-studio:doc:v1')")
await nav(BASE + '/')
await openPanel()
await clickCenter('.uis-pagetab.add')
await sleep(1200)
const raw = await ev("localStorage.getItem('dsh-ui-studio:doc:v1')")
if (!raw) throw new Error('doc not persisted')
const doc = JSON.parse(raw)
const p1 = (doc.pages || []).filter((p) => !p.modal)[0]
const two = (p1.els || []).slice(0, 2)
const x0 = Math.min(two[0].x, two[1].x) - 8
const y0 = Math.min(two[0].y, two[1].y) - 8
const x1 = Math.max(two[0].x + two[0].w, two[1].x + two[1].w) + 8
const y1 = Math.max(two[0].y + two[0].h, two[1].y + two[1].h) + 8
const kids = two.map((e) => Object.assign({}, e, { x: e.x - x0, y: e.y - y0 }))
const grp = { id: 'g-test1', kind: 'group', name: '整体 · 2 个', x: x0, y: y0, w: Math.max(8, x1 - x0), h: Math.max(8, y1 - y0), style: { fillMode: 'none' }, props: { kids } }
p1.els = (p1.els || []).filter((e) => two.every((t) => t.id !== e.id)).concat([grp])
doc.pages = doc.pages.map((q) => (q.id === p1.id ? p1 : q))
const seeded = JSON.stringify(doc)
console.log('seed kids:', kids.length, 'p1 els:', p1.els.length)

// 在同一 origin 的 404 页写 localStorage，避免面板内存态把注入覆盖
await nav(BASE + '/__seed-group')
await ev('localStorage.setItem("dsh-ui-studio:doc:v1", ' + JSON.stringify(seeded) + ')')
await nav(BASE + '/')
await openPanel()
const ids = await ev("(function(){return [].slice.call(document.querySelectorAll('.uis-el')).map(function(e){return e.getAttribute('data-el')})})()")
console.log('has group el:', ids.indexOf('g-test1') >= 0, 'count:', ids.length)
await clickCenter('[data-el="g-test1"]')
await sleep(600)
await shot('63-v11-group-canvas.png')

await clickExact('导出包')
await sleep(1200)
await clickExact('开始导出')
await sleep(2600)
console.log('toast:', await ev("(function(){var t=document.querySelector('.uis-toast');return t?t.textContent:''})()"))
const html = fs.readFileSync(EXPORT_DIR + '\\index.html', 'utf8')
console.log('html size:', html.length, 'groupInHtml:', html.includes('g-test1'))
const jsonFile = fs.readdirSync(EXPORT_DIR).filter((f) => /json$/i.test(f))[0]
if (jsonFile) {
  const j = JSON.parse(fs.readFileSync(EXPORT_DIR + '\\' + jsonFile, 'utf8'))
  const els = ((j.pages || [])[0] || {}).els || []
  const g = els.filter((e) => e.kind === 'group')[0]
  console.log('json group:', g ? { id: g.id, kids: (g.props && g.props.kids || []).length, kidKinds: (g.props.kids || []).map((k) => k.kind) } : null)
}
await nav('file:///' + EXPORT_DIR.replace(/\\/g, '/') + '/index.html')
await shot('64-v11-export-group.png')
ws.close(); process.exit(0)
