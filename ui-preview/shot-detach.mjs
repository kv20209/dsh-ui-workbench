import fs from 'node:fs'
import http from 'node:http'
const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const getJSON = (p) => new Promise((res, rej) => http.get('http://127.0.0.1:9422' + p, (r) => { let d = ''; r.on('data', (c) => (d += c)); r.on('end', () => res(JSON.parse(d))) }).on('error', rej))
const tab = (await getJSON('/json/list')).filter((t) => t.type === 'page')[0]
const ws = new WebSocket(tab.webSocketDebuggerUrl)
let id = 0
const pend = new Map()
const send = (m, p) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method: m, params: p || {} })) })
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result); pend.delete(m.id) } }
await new Promise((r) => (ws.readyState === 1 ? r() : ws.addEventListener('open', r)))
await send('Runtime.enable'); await send('Page.enable')
const ev = async (x) => (await send('Runtime.evaluate', { expression: x, returnByValue: true })).result?.value
const box = await ev(`(function(){var e=document.querySelector('.uis-lgx.txt');if(!e)return null;var r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,name:e.getAttribute('data-lay-id')}})()`)
console.log('target', box)
for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: box.x, y: box.y, button: 'left', clickCount: 1 })
await sleep(700)
console.log('after', await ev(`(function(){var kid=document.querySelectorAll('.uis-lgx.txt');var t=document.querySelector('.uis-toast');return {kidBtns:kid.length,toast:t?t.textContent.trim():null}})()`))
fs.writeFileSync('ui-preview/shots/67-v11-detached.png', Buffer.from((await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true })).data, 'base64'))
console.log('saved 67')
ws.close(); process.exit(0)
