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
  if (m.method === 'Runtime.exceptionThrown') errs.push((m.params.exceptionDetails.exception || {}).description || m.params.exceptionDetails.text)
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errs.push('console:' + (m.params.args || []).map(a => a.value || '').join(' '))
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) }
}
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result && r.result.result ? r.result.result.value : null }
const key = async (k, mods = 0) => {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: k, windowsVirtualKeyCode: k === 'Escape' ? 27 : 0, modifiers: mods })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: k, windowsVirtualKeyCode: k === 'Escape' ? 27 : 0, modifiers: mods })
}
const leftovers = () => ev(`(function(){
  var sel = ['.uis-ask-wrap','.uis-cpop','.uis-menu','.uis-modal','.uis-popwrap','.uis-selbox','.uis-marq']
  var o = {}
  sel.forEach(function(s){ o[s] = document.querySelectorAll(s).length })
  o.menuOpen = document.querySelectorAll('.uis-menu').length
  o.askOrphan = document.querySelectorAll('.uis-ask-wrap').length
  return JSON.stringify(o)
})()`)

await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 950, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: cookie.name, value: cookie.value, domain: '127.0.0.1', path: '/' })
await send('Page.navigate', { url: cookie.url })
await sleep(2600)
await ev("Array.from(document.querySelectorAll('button')).forEach(function(n){ if(n.textContent.trim()==='UI 工作台') n.click() }); 1")
await sleep(900)

const R = {}
await ev("(function(){ var t=Array.from(document.querySelectorAll('.uis-tab')).filter(function(n){return n.textContent.trim()==='预设'})[0]; if(t) t.click(); return !!t })()")
await sleep(600)
R.cards = await ev("document.querySelectorAll('.uis-pcard').length")
R.counts = []
for (let i = 0; i < 5; i++) {
  const n = await ev(`(function(){ var b=document.querySelectorAll('.uis-pcard')[${i}]; if(!b) return -1; b.click(); return document.querySelectorAll('.uis-canvas .uis-el').length })()`)
  await sleep(500)
  R.counts.push(n)
}
R.after = await ev("document.querySelectorAll('.uis-canvas .uis-el').length")
R.errs0 = errs.slice(0, 4)
console.log('presets', JSON.stringify(R))
const shot0 = await send('Page.captureScreenshot', { format: 'png' })
fs.writeFileSync(new URL('./shots/67-preset-insert.png', import.meta.url), Buffer.from(shot0.result.data, 'base64'))
ws.close(); process.exit(0)
// 预设卡片测试
for (let i = 0; i < 5; i++) {
  await ev("(function(){ var el=document.querySelector('.uis-canvas .uis-el'); if(!el) return 0; var r=el.getBoundingClientRect(); el.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,clientX:r.left+10,clientY:r.top+10})); return 1 })()")
  await sleep(120)
}
R.menuReopen = await ev("document.querySelectorAll('.uis-menu').length")
await key('Escape'); await sleep(200)
R.menuAfterEsc = await ev("document.querySelectorAll('.uis-menu').length")

// 2) 取色器连开 3 次 + 点外部
for (let i = 0; i < 3; i++) { await ev("(function(){ var c=document.querySelector('.uis-cpk'); if(c) c.click(); return !!c })()"); await sleep(150) }
R.pickerOpen = await ev("document.querySelectorAll('.uis-cpop').length")
await send("Input.dispatchMouseEvent", { type: "mousePressed", x: 740, y: 470, button: "left", clickCount: 1 }); await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 740, y: 470, button: "left", clickCount: 1 })
await sleep(200)
R.pickerAfterOutside = await ev("document.querySelectorAll('.uis-cpop').length")

// 3) 改名弹窗连开 3 次 + Esc
await ev("(function(){ var t=Array.from(document.querySelectorAll('.uis-tab')).filter(function(n){return n.textContent.trim()==='图层'})[0]; if(t) t.click(); return 1 })()")
await sleep(500)
for (let i = 0; i < 3; i++) {
  await ev("(function(){ var n=document.querySelector('.uis-lname'); if(n) n.click(); return !!n })()")
  await sleep(150)
}
R.askOpen = await ev("document.querySelectorAll('.uis-ask-wrap').length")
await key('Escape'); await sleep(200)
R.askAfterEsc = await ev("document.querySelectorAll('.uis-ask-wrap').length")

// 4) 导出弹窗连开 3 次 + 关闭
for (let i = 0; i < 3; i++) { await ev("(function(){ var b=document.querySelector('.uis-btn.primary'); if(b) b.click(); return !!b })()"); await sleep(250) }
R.modalOpen = await ev("document.querySelectorAll('.uis-modal').length")
await key("Escape")
await sleep(200)
R.modalAfterClose = await ev("document.querySelectorAll('.uis-modal').length")

R.errs = errs.slice(0, 6)
R.left = await leftovers()
console.log('report', JSON.stringify(R))
const shot = await send('Page.captureScreenshot', { format: 'png' })
fs.writeFileSync(new URL('./shots/66-abuse-state.png', import.meta.url), Buffer.from(shot.result.data, 'base64'))
ws.close(); process.exit(0)
