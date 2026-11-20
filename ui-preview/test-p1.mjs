// P1 交互验收：真页面里点选 / 拖动 / 改尺寸 / 撤销 / 刷新不丢，并截图。
// 前置：先跑 auth-probe.mjs 生成 auth-cookie.json。
import fs from 'node:fs'
import path from 'node:path'

const HERE = import.meta.dirname
const PORT = 9422
const BASE = 'http://127.0.0.1:56118/'
const OUT = path.join(HERE, 'shots')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const auth = JSON.parse(fs.readFileSync(path.join(HERE, 'auth-cookie.json'), 'utf8'))

async function newTarget() {
  for (const method of ['PUT', 'GET']) {
    const r = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method })
    if (r.ok) return r.json()
  }
  throw new Error('cannot create target')
}

function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl)
    let id = 0
    const pending = new Map()
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data)
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id)
        pending.delete(msg.id)
        msg.error ? rej(new Error(JSON.stringify(msg.error))) : res(msg.result)
      }
    })
    ws.addEventListener('error', (e) => reject(new Error('ws ' + e.message)))
    ws.addEventListener('open', () => resolve({
      send(method, params = {}) {
        return new Promise((res, rej) => {
          const mid = ++id
          pending.set(mid, { res, rej })
          ws.send(JSON.stringify({ id: mid, method, params }))
        })
      },
      close() { ws.close() },
    }))
  })
}

const target = await newTarget()
const cdp = await connect(target.webSocketDebuggerUrl)
await cdp.send('Page.enable')
await cdp.send('Runtime.enable')
await cdp.send('Network.enable')
await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await cdp.send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })

async function evaluate(expression) {
  const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (r.exceptionDetails) throw new Error('page error: ' + JSON.stringify(r.exceptionDetails).slice(0, 500))
  return r.result.value
}

async function shot(name) {
  const s = await cdp.send('Page.captureScreenshot', { format: 'png' })
  fs.writeFileSync(path.join(OUT, name), Buffer.from(s.data, 'base64'))
  console.log('saved', name)
}

async function dismissAndOpen() {
  await evaluate(`(() => {
    const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el) => /^(继续|知道了|我知道了)$/.test((el.textContent || '').trim()));
    if (b) b.click();
    return true;
  })()`)
  await sleep(1000)
  await evaluate(`(() => {
    const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent || '').trim() === 'UI 工作台');
    (leaf.closest('button') || leaf).click();
    return true;
  })()`)
  await sleep(2000)
}

async function openPanel() {
  await cdp.send('Page.navigate', { url: BASE })
  await sleep(9000)
  await dismissAndOpen()
}

async function mouse(type, x, y) {
  await cdp.send('Input.dispatchMouseEvent', {
    type,
    x: Math.round(x),
    y: Math.round(y),
    button: type === 'mouseMoved' ? 'none' : 'left',
    buttons: type === 'mouseReleased' ? 0 : 1,
    clickCount: 1,
  })
}

const FIND_BTN = `Array.from(document.querySelectorAll('.uis-canvas .uis-el')).filter((e) => (e.textContent || '').includes('导出报表')).pop()`
const FIND_SLOT = `Array.from(document.querySelectorAll('.uis-canvas .uis-el')).find((e) => (e.textContent || '').includes('插槽'))`

await openPanel()

const layout = await evaluate(`(() => {
  const els = Array.from(document.querySelectorAll('.uis-canvas .uis-el'));
  const c = document.querySelector('.uis-canvas').getBoundingClientRect();
  return { count: els.length, canvas: { x: Math.round(c.x), y: Math.round(c.y), w: Math.round(c.width), h: Math.round(c.height) },
    names: els.map((e) => e.textContent.trim().slice(0, 8)) };
})()`)
console.log('layout', JSON.stringify(layout))

const btnRect = await evaluate(`(() => {
  const el = ${FIND_BTN};
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), left: el.style.left, top: el.style.top, cls: el.getAttribute('data-kind') };
})()`)
console.log('button before', JSON.stringify(btnRect))

const cx = btnRect.x + btnRect.w / 2
const cy = btnRect.y + btnRect.h / 2
await mouse('mousePressed', cx, cy)
await sleep(120)
await mouse('mouseMoved', cx + 60, cy + 40)
await sleep(120)
await mouse('mouseMoved', cx + 120, cy + 80)
await sleep(160)
await shot('10-app-p1-drag.png')
await mouse('mouseReleased', cx + 120, cy + 80)
await sleep(900)

const afterDrag = await evaluate(`(() => {
  const el = ${FIND_BTN};
  return { left: el.style.left, top: el.style.top, status: document.querySelector('.uis-status').innerText.replace(/\\n/g, ' | ') };
})()`)
console.log('after drag', JSON.stringify(afterDrag))

// 选中「插槽占位」（画布中间，四周有空间，能验证放大）
const slotPoint = await evaluate(`(() => {
  const el = ${FIND_SLOT};
  const r = el.getBoundingClientRect();
  return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + 24) };
})()`)
await mouse('mousePressed', slotPoint.x, slotPoint.y)
await mouse('mouseReleased', slotPoint.x, slotPoint.y)
await sleep(700)

const handle = await evaluate(`(() => {
  const hd = document.querySelector('.uis-hd[data-d="se"]');
  if (!hd) return null;
  const r = hd.getBoundingClientRect();
  return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
})()`)
console.log('handle', JSON.stringify(handle))
if (handle) {
  await mouse('mousePressed', handle.x, handle.y)
  await sleep(100)
  await mouse('mouseMoved', handle.x + 26, handle.y + 16)
  await sleep(140)
  await mouse('mouseReleased', handle.x + 26, handle.y + 16)
  await sleep(800)
}
const afterResize = await evaluate(`(() => {
  const el = ${FIND_SLOT};
  return { w: el.style.width, h: el.style.height,
    selected: (document.querySelector('.uis-selbox .lbl') || {}).textContent };
})()`)
console.log('after resize', JSON.stringify(afterResize))
await shot('11-app-p1-selected.png')

const undo = await evaluate(`(() => {
  const b = Array.from(document.querySelectorAll('.uis-btn')).find((el) => (el.textContent || '').trim() === '↶');
  if (!b) return { ok: false };
  b.click();
  return { ok: true };
})()`)
await sleep(700)
const afterUndo = await evaluate(`(() => { const el = ${FIND_SLOT}; return { w: el.style.width, h: el.style.height }; })()`)
console.log('undo', JSON.stringify(undo), 'after undo', JSON.stringify(afterUndo))

const added = await evaluate(`(() => {
  const t = document.querySelector('[data-add="rect"]');
  if (!t) return { ok: false };
  t.click();
  return { ok: true };
})()`)
await sleep(1200)
const beforeReload = await evaluate(`(() => {
  const raw = localStorage.getItem('dsh-ui-studio:doc:v1');
  const doc = raw ? JSON.parse(raw) : null;
  return { els: doc ? doc.els.length : -1, status: document.querySelector('.uis-status').innerText.split('\\n')[0] };
})()`)
console.log('added', JSON.stringify(added), 'saved doc', JSON.stringify(beforeReload))

await evaluate(`location.reload()`)
await sleep(9000)
await dismissAndOpen()
const afterReload = await evaluate(`(() => {
  const els = Array.from(document.querySelectorAll('.uis-canvas .uis-el'));
  const el = ${FIND_BTN};
  return { count: els.length, left: el ? el.style.left : null, top: el ? el.style.top : null };
})()`)
console.log('after reload', JSON.stringify(afterReload))
await shot('12-app-p1-reload.png')
cdp.close()
