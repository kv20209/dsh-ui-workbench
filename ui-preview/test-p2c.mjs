// P2-C 验收：容器排版（拖入/横排/纵排/换行/取出）
import fs from 'node:fs'
import path from 'node:path'
const HERE = import.meta.dirname
const BASE = 'http://127.0.0.1:56118/'
const OUT = path.join(HERE, 'shots')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const auth = JSON.parse(fs.readFileSync(path.join(HERE, 'auth-cookie.json'), 'utf8'))
const r0 = await fetch('http://127.0.0.1:9422/json/new?about:blank', { method: 'PUT' })
const t = await r0.json()
const ws = new WebSocket(t.webSocketDebuggerUrl)
let id = 0
const pend = new Map()
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p[1](new Error(JSON.stringify(m.error))) : p[0](m.result) } })
await new Promise((res) => ws.addEventListener('open', res))
const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pend.set(mid, [res, rej]); ws.send(JSON.stringify({ id: mid, method, params })) })
const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 300)); return r.result.value }
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })
async function openPanel() {
  await send('Page.navigate', { url: BASE }); await sleep(9000)
  await ev(`(() => { const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el) => /^(继续|知道了)$/.test((el.textContent||'').trim())); if (b) b.click(); return 1 })()`)
  await sleep(600)
  await ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); if (leaf) (leaf.closest('button')||leaf).click(); return 1 })()`)
  await sleep(2200)
}
async function mouse(type, x, y) {
  await send('Input.dispatchMouseEvent', { type, x: Math.round(x), y: Math.round(y), button: type === 'mouseMoved' ? 'none' : 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 })
}
async function shot(name) { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name), Buffer.from(s.data, 'base64')); console.log('saved', name) }
async function clickAt(x, y) { await mouse('mouseMoved', x, y); await sleep(60); await mouse('mousePressed', x, y); await sleep(60); await mouse('mouseReleased', x, y); await sleep(400) }
async function clickSel(sel, text) {
  const ok = await ev(`(() => { const el = Array.from(document.querySelectorAll(${JSON.stringify(sel)})).find((x) => (x.textContent||'').trim() === ${JSON.stringify(text)}); if (!el) return false; el.click(); return true })()`)
  if (!ok) return false
  await sleep(500)
  return true
}
async function dragEl(expr, toDocX, toDocY) {
  const g = await ev(`(() => {
    const el = ${expr}; if (!el) return null;
    const r = el.getBoundingClientRect();
    const c = document.querySelector('.uis-canvas').getBoundingClientRect();
    const sc = c.width / 900;
    const from = { x: Math.round(r.x + r.width/2), y: Math.round(r.y + r.height/2) };
    const to = { x: Math.round(c.x + ${toDocX} * sc), y: Math.round(c.y + ${toDocY} * sc) };
    return { from, to };
  })()`)
  if (!g) return false
  await mouse('mouseMoved', g.from.x, g.from.y)
  await mouse('mousePressed', g.from.x, g.from.y)
  await sleep(80)
  for (let i = 1; i <= 6; i++) {
    await mouse('mouseMoved', g.from.x + ((g.to.x - g.from.x) * i) / 6, g.from.y + ((g.to.y - g.from.y) * i) / 6)
    await sleep(40)
  }
  await mouse('mouseReleased', g.to.x, g.to.y)
  await sleep(600)
  return true
}
const DOC = `JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}')`
const SUM = `(() => { const d = ${DOC}; const box = (d.els||[]).find((e)=>e.kind==='container'); const kids = (d.els||[]).filter((e)=>e.parent===box.id).map((e)=>({n:e.name,x:e.x,y:e.y,w:e.w})); return { box: box ? {x:box.x,y:box.y,w:box.w,h:box.h,props:box.props} : null, kids }; })()`

await openPanel()
await ev(`localStorage.removeItem('dsh-ui-studio:doc:v1')`)
await openPanel()

// 1) 加容器 + 调大小/位置
await clickSel('.uis-lcomp [data-add="container"], .uis-lscroll [data-add="container"]', '容器')
await sleep(600)
const setBox = await ev(`(() => {
  const inputs = Array.from(document.querySelectorAll('.uis-right .uis-num'));
  if (inputs.length < 4) return { ok: false, n: inputs.length };
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  const vals = ['420','220','480','170'];
  inputs.slice(0,4).forEach((inp, i) => { setter.call(inp, vals[i]); inp.dispatchEvent(new Event('input', { bubbles: true })); });
  return { ok: true, n: inputs.length };
})()`)
await sleep(800)
console.log('set box', setBox)
console.log('after box', await ev(SUM))

// 2) 加两个矩形，分别拖进容器
await clickSel('.uis-lscroll [data-add="rect"]', '矩形')
await sleep(500)
const rectA = `Array.from(document.querySelectorAll('.uis-canvas .uis-el')).filter((e)=>e.className.indexOf('is-sel')>=0)[0]`
await dragEl(rectA, 480 + 210, 220 + 85)
await sleep(500)
console.log('after A', await ev(SUM))

await clickSel('.uis-lscroll [data-add="rect"]', '矩形')
await sleep(500)
await dragEl(rectA, 480 + 380, 220 + 85)
await sleep(600)
console.log('after B', await ev(SUM))
await shot('19-app-p2c-container-row.png')

// 3) 选回容器（点容器标签）→ 切纵排
await sleep(500)
const tagClick = await ev(`(() => { const t = document.querySelector('.uis-ctag'); if (!t) return null; const r = t.getBoundingClientRect(); return { x: Math.round(r.x + r.width/2), y: Math.round(r.y + r.height/2) } })()`)
if (tagClick) { await clickAt(tagClick.x, tagClick.y); await sleep(600) }
console.log('sel container', await ev(`Array.from(document.querySelectorAll('.uis-right .uis-sect h4')).map((x)=>x.textContent.replace(/\\s+/g,' ').trim())`))
await clickSel('.uis-right .uis-mini3 div', '纵排')
await sleep(700)
console.log('after col', await ev(SUM))
await shot('20-app-p2c-container-col.png')

// 4) 切网格 + 换行参数
await clickSel('.uis-right .uis-mini3 div', '等分网格')
await sleep(700)
console.log('after grid', await ev(SUM))

// 5) 取出全部
const tookOut = await clickSel('.uis-right .uis-btn', '取出全部子元素')
await sleep(700)
console.log('takeout', { tookOut, after: await ev(SUM) })
ws.close()
