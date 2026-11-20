// CR-18 验收：生成页的「本机探测」「测试连接」结果卡 + 结果落新画布。
// 前置：node auth-probe.mjs（生成 auth-cookie.json）、node ensure-edge.mjs（9422）。
// 用法：node test-ai-probe.mjs [gen]
import fs from 'node:fs'
const cookie = JSON.parse(fs.readFileSync(new URL('./auth-cookie.json', import.meta.url), 'utf8'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const RUN_GEN = process.argv.includes('gen')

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
  if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.text + ':' + (m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description || ''))
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) }
}
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })
  if (r.result && r.result.exceptionDetails) throw new Error('page error: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300))
  return r.result && r.result.result ? r.result.result.value : null
}
const poll = async (label, expr, want, ms = 30000) => {
  const t0 = Date.now()
  let v = null
  while (Date.now() - t0 < ms) {
    v = await ev(expr)
    if (want(v)) return { ok: true, v, ms: Date.now() - t0 }
    await sleep(400)
  }
  return { ok: false, v, ms: Date.now() - t0, label }
}

await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 950, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: cookie.name, value: cookie.value, domain: '127.0.0.1', path: '/' })
await send('Page.navigate', { url: cookie.url })
await sleep(3000)
await ev("Array.from(document.querySelectorAll('button')).forEach(function(n){ if(n.textContent.trim()==='UI 工作台') n.click() }); 1")
await sleep(1000)
await ev("(function(){ var t=Array.from(document.querySelectorAll('.uis-tab')).filter(function(n){return n.textContent.trim()==='生成'})[0]; if(t)t.click(); return !!t })()")
await sleep(700)

console.log('genmode', await ev("localStorage.getItem('dsh-ui-studio:genmode:v1')"))
console.log('buttons', JSON.stringify(await ev("Array.from(document.querySelectorAll('.uis-aitools button')).map(function(b){return b.textContent.trim()})")))
const before = await ev("(function(){var d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}');return {pages:(d.pages||[]).length, pageId:d.pageId, tabs:document.querySelectorAll('.uis-pagetab').length}})()")
console.log('before', JSON.stringify(before))

// 1) 本机探测
await ev("(function(){var b=document.querySelector('[data-ai-probe]');if(b)b.click();return !!b})()")
const p = await poll('probe', "document.querySelector('[data-ai-result]').textContent", (v) => v && v.indexOf('正在探测') < 0 && v.length > 0, 20000)
console.log('probe', p.ok, p.ms + 'ms', JSON.stringify((p.v || '').slice(0, 500)))

// 2) 测试连接（按当前生成方式）
await ev("(function(){var b=document.querySelector('[data-ai-test]');if(b)b.click();return !!b})()")
const t = await poll('test', "document.querySelector('[data-ai-result]').textContent", (v) => v && v.indexOf('正在测试') < 0 && v.indexOf('正在探测') < 0 && v.indexOf('正在验证') < 0 && v.indexOf('测试连接') >= 0, 45000)
console.log('test', t.ok, t.ms + 'ms', JSON.stringify((t.v || '').slice(0, 500)))

await ev("(function(){ document.querySelectorAll('div').forEach(function(d){ var st=getComputedStyle(d); if(st.position==='fixed' && Number(st.zIndex)>=10){ var r=d.getBoundingClientRect(); if(r.left>innerWidth-420 && r.top>innerHeight-420) d.style.display='none' } }); return 1 })()")
await sleep(300)
const shot = await send('Page.captureScreenshot', { format: 'png' })
fs.writeFileSync(new URL('./shots/77-app-ai-probe.png', import.meta.url), Buffer.from(shot.result.data, 'base64'))
console.log('shot 77 saved')

if (RUN_GEN) {
  await ev("(function(){var ta=document.querySelector('[data-gen-prompt]'); if(!ta) return 'no-ta'; ta.value='一个只有标题和主按钮的极简落地页'; return ta.value})()")
  const gmode = await ev("localStorage.getItem('dsh-ui-studio:genmode:v1')")
  console.log('gen with mode', gmode)
  await ev("(function(){var b=document.querySelector('[data-gen=\"go\"]');if(b)b.click();return !!b})()")
  const g = await poll('gen', "document.querySelectorAll('.uis-pagetab').length", (v) => Number(v) > Number(before.tabs), 180000)
  await sleep(1200)
  const after = await ev("(function(){var d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}');var p=(d.pages||[]).filter(function(x){return x.id===d.pageId})[0]||{};return {pages:(d.pages||[]).length, name:d.pageName, els:(d.els||[]).length, snapEls:(p.els||[]).length, tabs:document.querySelectorAll('.uis-pagetab').length, activeTab:(document.querySelector('.uis-pagetab.on')||{}).textContent}})()")
  console.log('gen', g.ok, g.ms + 'ms', JSON.stringify(after))
  const shot2 = await send('Page.captureScreenshot', { format: 'png' })
  fs.writeFileSync(new URL('./shots/78-app-gen-newpage.png', import.meta.url), Buffer.from(shot2.result.data, 'base64'))
  console.log('shot 78 saved')
}

console.log('errs', JSON.stringify(errs))
ws.close(); process.exit(0)
