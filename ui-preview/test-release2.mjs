import fs from 'node:fs'

const cookie = JSON.parse(fs.readFileSync(new URL('./auth-cookie.json', import.meta.url), 'utf8'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const out = []
const mark = (n, ok, x) => { out.push({ n, ok, x }); console.log((ok ? 'PASS ' : 'FAIL ') + n + (x ? ' :: ' + x : '')) }

const tgt = await (await fetch('http://127.0.0.1:9422/json/new?' + encodeURIComponent('about:blank'), { method: 'PUT' })).json()
const ws = new WebSocket(tgt.webSocketDebuggerUrl)
await new Promise((r) => (ws.onopen = r))
let id = 0
const pend = new Map()
const errs = []
ws.onmessage = (e) => {
  const m = JSON.parse(e.data)
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return }
  if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.text || '')
}
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (x) => { const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); return r.result && r.result.result ? r.result.result.value : null }
const mouse = (type, x, y, extra = {}) => send('Input.dispatchMouseEvent', Object.assign({ type, x, y, button: 'left', clickCount: 1 }, extra))
const click = async (x, y, modifiers = 0) => { await mouse('mouseMoved', x, y, { modifiers, buttons: 0 }); await mouse('mousePressed', x, y, { modifiers, buttons: 1 }); await mouse('mouseReleased', x, y, { modifiers, buttons: 0 }); await sleep(250) }
const drag = async (x, y, dx, dy) => {
  await mouse('mouseMoved', x, y, { buttons: 0 }); await mouse('mousePressed', x, y, { buttons: 1 })
  for (let k = 1; k <= 4; k++) { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x + (dx * k) / 4, y: y + (dy * k) / 4, button: 'left', buttons: 1 }); await sleep(60) }
  await mouse('mouseReleased', x + dx, y + dy, { buttons: 0 }); await sleep(350)
}
const rectOf = async (selOrExpr) => ev(`(function(){ var e=${selOrExpr}; if(!e) return null; var r=e.getBoundingClientRect(); return [r.left,r.top,r.width,r.height] })()`)

await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 950, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: cookie.name, value: cookie.value, domain: '127.0.0.1', path: '/' })
await send('Page.navigate', { url: cookie.url }); await sleep(2600)
await ev("localStorage.removeItem('dsh-ui-studio:doc:v1');1"); await send('Page.reload'); await sleep(2400)
await ev("Array.from(document.querySelectorAll('button')).forEach(function(n){ if(n.textContent.trim()==='UI 工作台') n.click() });1"); await sleep(1500)

// A. 真鼠标拖动 + 撤销按钮
const e0 = await rectOf("document.querySelectorAll('.uis-canvas > .uis-el')[0]")
const before = await ev("(function(){var e=document.querySelectorAll('.uis-canvas > .uis-el')[0]; return e.style.left+','+e.style.top})()")
await drag(e0[0] + e0[2] / 2, e0[1] + e0[3] / 2, 80, 50)
const afterDrag = await ev("(function(){var e=document.querySelectorAll('.uis-canvas > .uis-el')[0]; return e.style.left+','+e.style.top})()")
const ub = await rectOf("Array.from(document.querySelectorAll('.uis-btn')).filter(function(n){return (n.getAttribute('title')||'').indexOf('撤销（Ctrl')===0})[0]")
if (ub) await click(ub[0] + ub[2] / 2, ub[1] + ub[3] / 2)
await sleep(500)
const afterUndo = await ev("(function(){var e=document.querySelectorAll('.uis-canvas > .uis-el')[0]; return e.style.left+','+e.style.top})()")
mark('真鼠标拖动', afterDrag !== before, before + ' -> ' + afterDrag)
mark('撤销按钮回原位', afterUndo === before, afterDrag + ' -> ' + afterUndo)

// B. 动效三开关（真实点击）
await ev("(function(){var t=Array.from(document.querySelectorAll('.uis-tab')).filter(function(n){return n.textContent.trim()==='动效库'})[0]; if(t) t.click(); return 1})()"); await sleep(700)
const e1 = await rectOf("document.querySelectorAll('.uis-canvas > .uis-el')[0]")
await click(e1[0] + e1[2] / 2, e1[1] + e1[3] / 2)
await ev("(function(){var a=document.querySelector('[data-anim=\"fadeIn\"]'); if(a) a.click(); return !!a})()"); await sleep(700)
const a1 = await ev("(function(){var e=document.querySelectorAll('.uis-canvas > .uis-el')[0]; return getComputedStyle(e).animationName})()")
await ev("(function(){var s=Array.from(document.querySelectorAll('.uis-sect')).filter(function(n){var h=n.querySelector('h4'); return h&&h.textContent.indexOf('动效')===0})[0]; if(s) s.scrollIntoView({block:'center'}); return 1})()"); await sleep(500)
const tg = await rectOf("Array.from(document.querySelectorAll('.uis-tgl')).filter(function(n){return n.textContent.indexOf('点击时')>=0})[0]")
const eg = await rectOf("Array.from(document.querySelectorAll('.uis-tgl')).filter(function(n){return n.textContent.indexOf('进入时')>=0})[0]")
if (tg) await click(tg[0] + tg[2] / 2, tg[1] + tg[3] / 2)
if (eg) await click(eg[0] + eg[2] / 2, eg[1] + eg[3] / 2)
await sleep(600)
const a2 = await ev("(function(){var e=document.querySelectorAll('.uis-canvas > .uis-el')[0]; return getComputedStyle(e).animationName})()")
const e2 = await rectOf("document.querySelectorAll('.uis-canvas > .uis-el')[0]")
await click(e2[0] + e2[2] / 2, e2[1] + e2[3] / 2); await sleep(500)
const a3 = await ev("(function(){var e=document.querySelectorAll('.uis-canvas > .uis-el')[0]; return getComputedStyle(e).animationName})()")
mark('应用动效', String(a1).indexOf('uis-fadeIn') >= 0, a1)
mark('两个开关：进入关+点击开 => 静态', String(a2) === 'none', a2)
mark('点元素才播', String(a3).indexOf('uis-fadeIn') >= 0, a3)

// C. Shift 追加 / Ctrl 移除 / 空白清空（真实鼠标 + 修饰键）
await ev("(function(){var t=Array.from(document.querySelectorAll('.uis-tab')).filter(function(n){return n.textContent.trim()==='组件'})[0]; if(t) t.click(); return 1})()"); await sleep(600)
const r0 = await rectOf("document.querySelectorAll('.uis-canvas > .uis-el')[0]")
const r1 = await rectOf("document.querySelectorAll('.uis-canvas > .uis-el')[1]")
await click(r0[0] + 6, r0[1] + 6)
const c1 = await ev("document.querySelectorAll('.is-msel').length")
await click(r1[0] + 6, r1[1] + 6, 8)
const c2 = await ev("document.querySelectorAll('.is-msel').length")
await click(r1[0] + 6, r1[1] + 6, 2)
const c3 = await ev("document.querySelectorAll('.is-msel').length")
const cw = await rectOf("document.querySelector('.uis-canvaswrap')")
await click(cw[0] + 4, cw[1] + 4)
const c4 = await ev("document.querySelectorAll('.is-msel').length")
mark('Shift 追加 / Ctrl 移除 / 空白清空', [c1, c2, c3, c4].join(',') === '0,2,1,0', [c1, c2, c3, c4].join(','))
mark('无 JS 异常', errs.length === 0, JSON.stringify(errs.slice(0, 2)))
fs.writeFileSync(new URL('./release-mouse-report.json', import.meta.url), JSON.stringify(out, null, 2))
console.log('SUMMARY ' + out.filter((o) => o.ok).length + '/' + out.length)
ws.close(); process.exit(0)
