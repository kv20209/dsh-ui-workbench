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
const logs = []
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && waiting.has(m.id)) { const { res } = waiting.get(m.id); waiting.delete(m.id); res(m) } else if (m.method === 'Runtime.exceptionThrown') { logs.push('EXC ' + (m.params.exceptionDetails && (m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description || m.params.exceptionDetails.text))) } else if (m.method === 'Log.entryAdded') { logs.push('LOG ' + m.params.entry.level + ' ' + String(m.params.entry.text).slice(0, 200)) } })
const send = (method, params) => new Promise((res) => { const i = ++id; waiting.set(i, { res }); ws.send(JSON.stringify({ id: i, method, params: params || {} })) })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result && r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result && r.result.result ? r.result.result.value : null }

await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Page.navigate', { url: BASE + '/?t=' + Date.now() })
await sleep(2500)
await ev(`localStorage.removeItem('dsh-ui-studio:doc:v1')`)
await send('Page.reload'); await sleep(2600)
await ev(`(function(){var b=[].slice.call(document.querySelectorAll('button')).filter(function(x){return x.textContent.trim()==='UI 工作台'})[0];if(b)b.click();return 1})()`)
await sleep(1800)
await ev(`(function(){var c=document.querySelector('.uis-comp[data-add="text"]');if(c)c.click();return 1})()`)
await sleep(900)
const rows = await ev(`(function(){var ts=document.querySelectorAll('.uis-tab');var t=[].slice.call(ts).filter(function(x){return x.textContent.trim()==='图层'})[0];if(t)t.click();return ts.length})()`)
await sleep(700)
console.log('tabs', rows, 'layRows', await ev(`document.querySelectorAll('[data-lay-el]').length`))
const pick = async (idx, shift) => ev(`(function(){var r=document.querySelectorAll('[data-lay-el]')[${idx}];if(!r)return 0;r.dispatchEvent(new MouseEvent('click',{bubbles:true,shiftKey:${shift}}));return 1})()`)
await pick(0, false); await sleep(250)
await pick(1, true); await sleep(350)
console.log('rightHead1', await ev(`(function(){var r=document.querySelector('.uis-right');return r?r.textContent.trim().slice(0,40):''})()`))
console.log('multiVal', await ev(`(function(){var r=document.querySelector('.uis-right');return r?/已选 (\\d+) 个/.test(r.textContent)?RegExp.$1:'none':''})()`))
console.log('toast1', await ev(`(function(){var n=document.querySelector('.uis-toast');return n?n.textContent.trim():''})()`))
console.log('bindClick', await ev(`(function(){var b=[].slice.call(document.querySelectorAll('.uis-right *')).filter(function(x){return x.children.length===0&&x.textContent.trim()==='绑定成一个整体'})[0];if(!b)return 0;b.click();return 1})()`))
await sleep(700)
console.log('toast2', await ev(`(function(){var n=document.querySelector('.uis-toast');return n?n.textContent.trim():''})()`))
console.log('rightHead2', await ev(`(function(){var r=document.querySelector('.uis-right');return r?r.textContent.trim().slice(0,40):''})()`))
console.log('canvasKinds', await ev(`(function(){var m={};[].slice.call(document.querySelectorAll('.uis-el')).forEach(function(e){var k=e.getAttribute('data-kind')||e.getAttribute('data-el-kind')||'?';m[k]=(m[k]||0)+1});return m})()`))
await ev(`(function(){var ts=document.querySelectorAll('.uis-tab');var t=[].slice.call(ts).filter(function(x){return x.textContent.trim()==='组件'})[0];if(t)t.click();return 1})()`)
await sleep(500)
console.log('rightHead3', await ev(`(function(){var r=document.querySelector('.uis-right');return r?r.textContent.trim().slice(0,40):''})()`))
console.log('saveClick', await ev(`(function(){var b=document.querySelector('[data-cat-act="save"]');if(!b)return 0;b.click();return 1})()`))
await sleep(500)
console.log('toast3', await ev(`(function(){var n=document.querySelector('.uis-toast');return n?n.textContent.trim():''})()`))
console.log('ask', await ev(`document.querySelectorAll('.uis-ask-wrap').length`))
console.log('logs', logs.slice(-6))
try { ws.close() } catch (e) {}
process.exit(0)
