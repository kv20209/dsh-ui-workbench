import http from 'node:http'
import fs from 'node:fs'
const get = (p) => new Promise((res, rej) => http.get('http://127.0.0.1:9422' + p, (r) => { let d = ''; r.on('data', (c) => (d += c)); r.on('end', () => res(JSON.parse(d))) }).on('error', rej))
const tab = (await get('/json/list')).filter((t) => t.type === 'page')[0]
const ws = new WebSocket(tab.webSocketDebuggerUrl)
let id = 0
const pend = new Map()
const send = (m, p) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p || {} })) })
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result); pend.delete(m.id) } }
await new Promise((r) => (ws.readyState === 1 ? r() : ws.addEventListener('open', r)))
await send('Runtime.enable')

const sel = '.uis-top .uis-btn'
const label = '导出包'
const expr = `(function(){
  var els=[].slice.call(document.querySelectorAll(${JSON.stringify(sel)}));
  var el=label?els.filter(function(x){return x.textContent.trim()===${JSON.stringify(label)}})[0]:els[0];
  if(!el) return null;
  var r=el.getBoundingClientRect();
  return {x:r.left+r.width/2, y:r.top+r.height/2, w:r.width, h:r.height, n:els.length};
})()`
console.log('expr:', expr)
const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })
console.log(JSON.stringify(r).slice(0, 600))
ws.close(); process.exit(0)
