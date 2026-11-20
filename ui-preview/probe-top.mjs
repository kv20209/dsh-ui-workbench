import fs from 'node:fs'
import http from 'node:http'
const BASE = 'http://127.0.0.1:60661'
const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))
const ck = Array.isArray(cookie) ? cookie : cookie.cookies || [cookie]
const getJSON = (u) => new Promise((res, rej) => { http.get(u, (r) => { let b = ''; r.on('data', (c) => (b += c)); r.on('end', () => { try { res(JSON.parse(b)) } catch { rej(new Error('bad')) } }) }).on('error', rej) })
const list = await getJSON('http://127.0.0.1:9422/json/list')
const page = list.find((t) => t.type === 'page' && String(t.url).includes('60661'))
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((r) => (ws.readyState === 1 ? r() : ws.addEventListener('open', r)))
let id = 0; const pend = new Map()
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) } })
const send = (m, p = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method: m, params: p })) })
const ev = async (x) => (await send('Runtime.evaluate', { expression: x, returnByValue: true })).result.result.value
await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
console.log(await ev(`(function(){
  var top=document.querySelector('.uis-top');
  var out=[]; for (var i=0;i<top.children.length;i++){ var c=top.children[i]; out.push({cls:c.className.slice(0,28), w:Math.round(c.getBoundingClientRect().width)}) }
  return {top:Math.round(top.getBoundingClientRect().width), kids:out}
})()`))
ws.close(); process.exit(0)
