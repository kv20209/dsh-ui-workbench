import fs from 'node:fs'
import http from 'node:http'
const get = (p) => new Promise((res, rej) => http.get('http://127.0.0.1:9422' + p, (r) => { let d = ''; r.on('data', (c) => (d += c)); r.on('end', () => res(JSON.parse(d))) }).on('error', rej))
const tab = (await get('/json/list')).filter((t) => t.type === 'page')[0]
const ws = new WebSocket(tab.webSocketDebuggerUrl)
let id = 0
const pend = new Map()
const send = (m, p) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method: m, params: p || {} })) })
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result); pend.delete(m.id) } }
await new Promise((r) => (ws.readyState === 1 ? r() : ws.addEventListener('open', r)))
await send('Runtime.enable')
const ev = async (x) => (await send('Runtime.evaluate', { expression: x, returnByValue: true })).result
console.log('url', JSON.stringify(await ev('location.href')))
console.log('top count', JSON.stringify(await ev("document.querySelectorAll('.uis-top').length")))
console.log('btns', JSON.stringify(await ev("(function(){return [].slice.call(document.querySelectorAll('.uis-btn')).map(function(b){return b.textContent.trim()}).slice(0,12)})()")))
console.log('export btn rect', JSON.stringify(await ev("(function(){var b=[].slice.call(document.querySelectorAll('.uis-btn')).filter(function(x){return x.textContent.trim()==='导出包'})[0]; if(!b) return null; var r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}})()")))
ws.close(); process.exit(0)
