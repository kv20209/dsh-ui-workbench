import fs from 'node:fs'
const BASE = 'http://127.0.0.1:60661'
const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))
const list = await (await fetch('http://127.0.0.1:9422/json/list')).json()
let tab = list.find(t => t.type === 'page' && t.url.startsWith(BASE)) || list.find(t => t.type === 'page')
if (!tab) { console.log('no tab'); process.exit(1) }
const { webSocketDebuggerUrl } = tab
const ws = new WebSocket(webSocketDebuggerUrl)
let id = 0
const pend = new Map()
const sleep = ms => new Promise(r => setTimeout(r, ms))
ws.addEventListener('message', ev => {
  const m = JSON.parse(ev.data)
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) }
})
await new Promise(r => ws.addEventListener('open', r))
function send(method, params) {
  return new Promise(res => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params: params || {} })) })
}
async function ev(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })
  return r.result && r.result.result ? r.result.result.value : null
}
await send('Network.enable')
await send('Network.setCookie', { name: cookie.name, value: cookie.value, domain: '127.0.0.1', path: '/', httpOnly: true })
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Page.navigate', { url: BASE })
await sleep(2500)
await ev("document.querySelectorAll('button').forEach(function(b){if(b.textContent.trim()==='UI 工作台')b.click()})")
await sleep(2000)
await ev("var t=[].slice.call(document.querySelectorAll('.uis-tab')).filter(function(x){return x.textContent.trim()==='预设'})[0];if(t)t.click()")
await sleep(1200)
const info = await ev("(function(){var c=document.querySelectorAll('.uis-pcard');var r=c[0]?c[0].getBoundingClientRect():null;return {n:c.length,w:r?Math.round(r.width):0,h:r?Math.round(r.height):0,scroll:(document.querySelector('.uis-left')||{}).scrollHeight}})()")
console.log(info)
await send('Page.captureScreenshot', { format: 'png' }).then(r => {
  fs.writeFileSync('ui-preview/shots/65-v11-presets-compact.png', Buffer.from(r.result.data, 'base64'))
})
// 裁左栏
const crop = await ev("(function(){var l=document.querySelector('.uis-left');var r=l.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height}})()")
const r2 = await send('Page.captureScreenshot', { format: 'png', clip: { x: crop.x, y: crop.y, width: crop.w, height: crop.h, scale: 1 }, captureBeyondViewport: true })
fs.writeFileSync('ui-preview/shots/65b-v11-presets-panel.png', Buffer.from(r2.result.data, 'base64'))
console.log('saved 65 / 65b')
ws.close()
process.exit(0)
