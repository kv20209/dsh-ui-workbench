// 验收「本机探测 → 结果填入 → 本机免费测通」分支。
// 前置：node auth-probe.mjs；node ui-preview/fake-llm.mjs models（另开一个终端）。
// 用法：node ui-preview/test-ai-found.mjs
import fs from 'node:fs'
const cookie = JSON.parse(fs.readFileSync(new URL('./auth-cookie.json', import.meta.url), 'utf8'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const list = await (await fetch('http://127.0.0.1:9422/json/list')).json()
for (const t of list) { try { await fetch('http://127.0.0.1:9422/json/close/' + t.id) } catch (e) {} }
const tgt = await (await fetch('http://127.0.0.1:9422/json/new?' + encodeURIComponent('about:blank'), { method: 'PUT' })).json()
const ws = new WebSocket(tgt.webSocketDebuggerUrl)
await new Promise((res) => (ws.onopen = res))
let id = 0
const pend = new Map()
const errs = []
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data)
  if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.text)
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) }
}
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result && r.result.result ? r.result.result.value : null }
const poll = async (expr, want, ms = 20000) => {
  const t0 = Date.now(); let v = null
  while (Date.now() - t0 < ms) { v = await ev(expr); if (want(v)) return v; await sleep(300) }
  return v
}
await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 950, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: cookie.name, value: cookie.value, domain: '127.0.0.1', path: '/' })
await send('Page.navigate', { url: cookie.url })
await sleep(3000)
const oldMode = await ev("localStorage.getItem('dsh-ui-studio:genmode:v1')")
await ev("Array.from(document.querySelectorAll('button')).forEach(function(n){ if(n.textContent.trim()==='UI 工作台') n.click() }); 1")
await sleep(1000)
await ev("(function(){ var t=Array.from(document.querySelectorAll('.uis-tab')).filter(function(n){return n.textContent.trim()==='生成'})[0]; if(t)t.click(); return !!t })()")
await sleep(700)

await ev("(function(){var b=document.querySelector('[data-ai-probe]');if(b)b.click();return !!b})()")
const res = await poll("document.querySelector('[data-ai-result]').textContent", (v) => v && v.indexOf('正在探测') < 0 && v.indexOf('本地 8000') >= 0, 20000)
console.log('probe', JSON.stringify((res || '').slice(0, 400)))
console.log('firstRow', await ev("(function(){var r=document.querySelectorAll('.uis-ares .it')[0];return r?r.textContent.trim().slice(0,60):'none'})()"))
const urlChip = await ev("(function(){var n=document.querySelector('[data-ai-fill=\"url\"]'); if(!n) return 'no-url-chip'; n.click(); return n.getAttribute('data-ai-val')})()")
const modelChip = await ev("(function(){var n=document.querySelector('[data-ai-fill=\"model\"]'); if(!n) return 'no-model-chip'; n.click(); return n.getAttribute('data-ai-val')})()")
await sleep(300)
console.log('fill', urlChip, modelChip, '=>', await ev("(document.querySelector('[data-ai=\"url\"]')||{}).value"), await ev("(document.querySelector('[data-ai=\"model\"]')||{}).value"), 'accOpen', await ev("(function(){var d=document.querySelector('details.uis-acc');return d?d.open:null})()"))

await ev("localStorage.setItem('dsh-ui-studio:genmode:v1','local'); 1")
await ev("(function(){var h=document.querySelector('[data-gm-toggle]');if(h&&!document.querySelector('.uis-gm').classList.contains('open'))h.click();return 1})()")
await sleep(300)
await ev("(function(){var o=document.querySelector('[data-gm=\"local\"]');if(o)o.click();return !!o})()")
await sleep(400)
await ev("(function(){var b=document.querySelector('[data-ai-test]');if(b)b.click();return !!b})()")
const t = await poll("document.querySelector('[data-ai-result]').textContent", (v) => v && v.indexOf('正在测试') < 0 && v.indexOf('测试连接') >= 0 && (v.indexOf(' 通') >= 0 || v.indexOf('不通') >= 0), 30000)
console.log('test', JSON.stringify((t || '').slice(-260)))
const shot = await send('Page.captureScreenshot', { format: 'png' })
fs.writeFileSync(new URL('./shots/79-app-ai-found.png', import.meta.url), Buffer.from(shot.result.data, 'base64'))
if (oldMode) await ev("localStorage.setItem('dsh-ui-studio:genmode:v1'," + JSON.stringify(oldMode) + ")")
else await ev("localStorage.removeItem('dsh-ui-studio:genmode:v1')")
console.log('errs', JSON.stringify(errs))
ws.close(); process.exit(0)
