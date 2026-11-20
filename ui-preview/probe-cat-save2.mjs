import fs from 'node:fs'
import http from 'node:http'
const BASE = 'http://127.0.0.1:60661'
const CDP = 'http://127.0.0.1:9422'
const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))
const getJSON = (url) => new Promise((res, rej) => { http.get(url, (r) => { let b = ''; r.on('data', (c) => (b += c)); r.on('end', () => { try { res(JSON.parse(b)) } catch (e) { rej(new Error('bad json')) } }) }).on('error', rej) })
const list = await getJSON(CDP + '/json/list')
const target = list.filter((t) => t.type === 'page' && t.url.includes('60661'))[0]
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((r) => { if (ws.readyState === 1) r(); else ws.addEventListener('open', () => r()) })
let id = 0
const waiting = new Map()
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && waiting.has(m.id)) { const { res } = waiting.get(m.id); waiting.delete(m.id); res(m) } })
const send = (method, params) => new Promise((res) => { const i = ++id; waiting.set(i, { res }); ws.send(JSON.stringify({ id: i, method, params: params || {} })) })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result && r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result && r.result.result ? r.result.result.value : null }
await send('Runtime.enable')
console.log('notice before', await ev(`(function(){var n=document.querySelector('[class*="notice"]');return n?n.textContent.trim():'(none)'})()`))
console.log('saveBtns', await ev(`(function(){return [].slice.call(document.querySelectorAll('[data-cat-act="save"]')).map(function(b){var r=b.getBoundingClientRect();return {tag:b.tagName,cls:String(b.className),x:Math.round(r.x),y:Math.round(r.y),vis:r.width>0}})})()`))
console.log('rightHead', await ev(`(function(){var r=document.querySelector('.uis-right');return r?r.textContent.trim().slice(0,30):''})()`))
console.log('clickSave', await ev(`(function(){var b=document.querySelector('[data-cat-act="save"]');if(!b)return 0;b.click();return 1})()`))
await sleep(600)
console.log('notice after', await ev(`(function(){var n=document.querySelector('[class*="notice"]');return n?n.textContent.trim():'(none)'})()`))
console.log('askAny', await ev(`(function(){var a=document.querySelector('[class*="ask"]');return {found:!!a, cls:a?String(a.className):'', html:a?String(a.outerHTML).slice(0,200):''}})()`))
try { ws.close() } catch (e) {}
process.exit(0)
