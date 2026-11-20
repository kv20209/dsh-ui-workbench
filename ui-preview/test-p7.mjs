// P7 验收：框选多个元素 + 图层面板（多选 / 层级上下移 / 双击改名）。截图 35/36。
// 前置：先跑 auth-probe.mjs 生成 auth-cookie.json。
import fs from 'node:fs'
import path from 'node:path'

const HERE = import.meta.dirname
const PORT = 9422
const BASE = 'http://127.0.0.1:56118/'
const OUT = path.join(HERE, 'shots')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const auth = JSON.parse(fs.readFileSync(path.join(HERE, 'auth-cookie.json'), 'utf8'))

const r0 = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })
const target = await r0.json()
const ws = new WebSocket(target.webSocketDebuggerUrl)
let id = 0
const pending = new Map()
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data)
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result) }
})
await new Promise((r) => ws.addEventListener('open', r))
const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pending.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })) })

await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })

async function evaluate(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (r.exceptionDetails) throw new Error('page error: ' + JSON.stringify(r.exceptionDetails).slice(0, 500))
  return r.result.value
}
async function shot(name) {
  const s = await send('Page.captureScreenshot', { format: 'png' })
  fs.writeFileSync(path.join(OUT, name), Buffer.from(s.data, 'base64'))
  console.log('saved', name)
}
async function openPanel() {
  await send('Page.navigate', { url: BASE })
  await sleep(9000)
  await evaluate(`(() => { const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el)=>/^(继续|知道了|我知道了)$/.test((el.textContent||'').trim())); if (b) b.click(); return true })()`)
  await sleep(800)
  await evaluate(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el)=>el.children.length===0 && (el.textContent||'').trim()==='UI 工作台'); (leaf.closest('button')||leaf).click(); return true })()`)
  await sleep(1800)
}
async function mouse(type, x, y, modifiers = 0) {
  await send('Input.dispatchMouseEvent', {
    type, x: Math.round(x), y: Math.round(y),
    button: type === 'mouseMoved' ? 'none' : 'left',
    buttons: type === 'mouseReleased' ? 0 : 1,
    clickCount: 1, modifiers,
  })
}

await openPanel()
await evaluate(`(() => { try { localStorage.removeItem('dsh-ui-studio:doc:v1') } catch (e) {} ; return true })()`)
await openPanel()

// 1) 框选
const box = await evaluate(`(() => {
  const els = Array.from(document.querySelectorAll('.uis-canvas > .uis-el'));
  const stat = els.find((e) => (e.textContent || '').includes('活跃用户'));
  const chart = els.find((e) => (e.textContent || '').includes('近 7 日趋势'));
  const a = stat.getBoundingClientRect(); const b = chart.getBoundingClientRect();
  return { x1: Math.round(a.x - 6), y1: Math.round(a.y - 6), x2: Math.round(b.x + b.width - 6), y2: Math.round(b.y + b.height - 6) };
})()`)
await mouse('mousePressed', box.x1, box.y1)
await sleep(120)
await mouse('mouseMoved', box.x2, box.y2)
await sleep(220)
const live = await evaluate(`(() => ({ marq: !!document.querySelector('.uis-marq'), msel: document.querySelectorAll('.uis-canvas .uis-el.is-msel').length }))()`)
console.log('marquee live', JSON.stringify(live))
await shot('35-app-p7-marquee.png')
await mouse('mouseReleased', box.x2, box.y2)
await sleep(600)
const done = await evaluate(`(() => ({
  marq: !!document.querySelector('.uis-marq'),
  msel: document.querySelectorAll('.uis-canvas .uis-el.is-msel').length,
  hasBind: Array.from(document.querySelectorAll('.uis-right *')).some((el) => (el.textContent || '').trim() === '绑定成一个整体'),
  status: (document.querySelector('.uis-status') || {}).innerText.replace(/\\n/g, ' | '),
}))()`)
console.log('marquee done', JSON.stringify(done))

// 2) 图层页签
await evaluate(`(() => { const t = Array.from(document.querySelectorAll('.uis-tab')).find((x) => x.textContent.trim() === '图层'); t.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window })); return true })()`)
await sleep(700)
const layers = await evaluate(`(() => {
  const rows = Array.from(document.querySelectorAll('.uis-lrow'));
  return {
    count: rows.length,
    msel: rows.filter((r) => r.classList.contains('msel')).length,
    names: rows.map((r) => r.querySelector('.uis-lname').textContent).slice(0, 6),
  };
})()`)
console.log('layers', JSON.stringify(layers))

// 3) 先点画布空白清选择，再在图层里 Shift 点两行 → 两行都选中
const blank = await evaluate(`(() => { const b = document.querySelector('.uis-canvas').getBoundingClientRect(); return { x: Math.round(b.x + 12), y: Math.round(b.y + b.height - 12) } })()`)
await mouse('mousePressed', blank.x, blank.y)
await sleep(60)
await mouse('mouseReleased', blank.x, blank.y)
await sleep(300)
await evaluate(`(() => { const t = Array.from(document.querySelectorAll('.uis-tab')).find((x) => x.textContent.trim() === '图层'); t.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window })); return true })()`)
await sleep(500)
const pts = await evaluate(`(() => {
  const rows = Array.from(document.querySelectorAll('.uis-lrow'));
  const pick = (n) => rows.find((r) => r.querySelector('.uis-lname').textContent.trim() === n);
  const f = (r) => { const b = r.getBoundingClientRect(); return { x: Math.round(b.x + 46), y: Math.round(b.y + b.height / 2) } };
  return { chart: f(pick('柱状图')), stat: f(pick('统计卡')) };
})()`)
await mouse('mousePressed', pts.stat.x, pts.stat.y, 8)
await sleep(80)
await mouse('mouseReleased', pts.stat.x, pts.stat.y, 8)
await sleep(300)
await mouse('mousePressed', pts.chart.x, pts.chart.y, 8)
await sleep(80)
await mouse('mouseReleased', pts.chart.x, pts.chart.y, 8)
await sleep(400)
const layerMulti = await evaluate(`(() => ({
  msel: document.querySelectorAll('.uis-lrow.msel').length,
  head: (document.querySelector('.uis-rhead') || {}).innerText,
  status: (document.querySelector('.uis-status') || {}).innerText.split('|')[0],
}))()`)
console.log('layer multi', JSON.stringify(layerMulti))
await shot('36-app-p7-layers.png')

// 4) 层级：把当前选中的图层 Ctrl+] 上移一层（看选中的那个 id 索引变化）
const before = await evaluate(`(() => {
  const on = document.querySelector('.uis-lrow.on');
  const els = Array.from(document.querySelectorAll('.uis-canvas > .uis-el'));
  const id = on.getAttribute('data-lay-el');
  return { id, idx: els.map((e) => e.getAttribute('data-el')).indexOf(id) };
})()`)
await evaluate(`(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: ']', ctrlKey: true, bubbles: true })); return true })()`)
await sleep(500)
const after = await evaluate(`(() => {
  const els = Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).map((e) => e.getAttribute('data-el'));
  return { idx: els.indexOf(${JSON.stringify(before)}.id) };
})()`)
console.log('layer order', JSON.stringify({ before: before.idx, after: after.idx }))

// 5) 双击图层行改名（直接派发 dblclick，避免 CDP 合成双击不稳定）
await evaluate(`(() => { window.prompt = () => '数据卡 A'; return true })()`)
const renamed = await evaluate(`(() => {
  const row = Array.from(document.querySelectorAll('.uis-lrow')).find((r) => r.querySelector('.uis-lname').textContent.trim() === '统计卡');
  row.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true, view: window }));
  return true;
})()`)
await sleep(700)
const renameRes = await evaluate(`(() => ({
  names: Array.from(document.querySelectorAll('.uis-lrow .uis-lname')).map((n) => n.textContent).slice(0, 5),
  renamed: Array.from(document.querySelectorAll('.uis-lrow .uis-lname')).some((n) => n.textContent.trim() === '数据卡 A'),
}))()`)
console.log('renamed', JSON.stringify(renameRes))

ws.close()
console.log('done')
