import fs from 'node:fs'
import http from 'node:http'
const BASE = 'http://127.0.0.1:60661'
const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))
const ck = Array.isArray(cookie) ? cookie : cookie.cookies || [cookie]
const getJSON = (u) => new Promise((res, rej) => http.get(u, (r) => { let b = ''; r.on('data', (c) => b += c); r.on('end', () => { try { res(JSON.parse(b)) } catch { rej(new Error('bad ' + b.slice(0, 60))) } }) }).on('error', rej))
const list = await getJSON('http://127.0.0.1:9422/json/list')
const page = list.find((t) => t.type === 'page' && String(t.url).includes('60661'))
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((r) => ws.readyState === 1 ? r() : ws.addEventListener('open', r))
let id = 0; const pend = new Map()
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) } })
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (x) => (await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true })).result.result.value
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

console.log('before', await ev(`(function(){var e=document.querySelector('.uis-pages');return {off:e.offsetHeight,cli:e.clientHeight}})()`))
await ev(`(function(){var st=document.createElement('style');st.id='probe-scroll';st.textContent='.uis-pages{scrollbar-gutter:stable}';document.head.appendChild(st);return 1})()`)
await sleep(300)
console.log('gutter', await ev(`(function(){var e=document.querySelector('.uis-pages');return {off:e.offsetHeight,cli:e.clientHeight}})()`))
await ev(`(function(){var st=document.getElementById('probe-scroll');st.textContent='.uis-pages{scrollbar-width:auto;scrollbar-gutter:stable}';return 1})()`)
await sleep(300)
console.log('auto+gutter', await ev(`(function(){var e=document.querySelector('.uis-pages');return {off:e.offsetHeight,cli:e.clientHeight}})()`))
await ev(`(function(){document.getElementById('probe-scroll').remove();return 1})()`)
ws.close(); process.exit(0)
