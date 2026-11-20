// P2-B 验收：画布预设/自定义尺寸、主题色引用、按钮四态、背景图上传、刷新持久。
// 前置：先跑 auth-probe.mjs 生成 auth-cookie.json；背景图由 run 命令生成 ui-preview\assets\bg-test.png。
import fs from 'node:fs'
import path from 'node:path'

const HERE = import.meta.dirname
const PORT = 9422
const BASE = 'http://127.0.0.1:56118/'
const OUT = path.join(HERE, 'shots')
const BGFILE = path.join(HERE, 'assets', 'bg-test.png')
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
await cdp.send('DOM.enable')
await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await cdp.send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })

async function evaluate(expression) {
  const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (r.exceptionDetails) throw new Error('page error: ' + JSON.stringify(r.exceptionDetails).slice(0, 400))
  return r.result.value
}
async function shot(name) {
  const s = await cdp.send('Page.captureScreenshot', { format: 'png' })
  fs.writeFileSync(path.join(OUT, name), Buffer.from(s.data, 'base64'))
  console.log('saved', name)
}
const CLOSE_NOTICE = `(() => { const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el) => /^(继续|知道了|我知道了)$/.test((el.textContent || '').trim())); if (b) b.click(); return true; })()`
const OPEN_PANEL = `(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent || '').trim() === 'UI 工作台'); if (!leaf) return false; (leaf.closest('button') || leaf).click(); return true; })()`
async function openPanel() {
  await cdp.send('Page.navigate', { url: BASE })
  await sleep(9000)
  await evaluate(CLOSE_NOTICE)
  await sleep(700)
  await evaluate(OPEN_PANEL)
  await sleep(2200)
}
async function mouse(type, x, y) {
  await cdp.send('Input.dispatchMouseEvent', { type, x: Math.round(x), y: Math.round(y), button: type === 'mouseMoved' ? 'none' : 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 })
}
async function clickAt(x, y) {
  await mouse('mouseMoved', x, y)
  await sleep(60)
  await mouse('mousePressed', x, y)
  await sleep(60)
  await mouse('mouseReleased', x, y)
  await sleep(400)
}
async function clickEl(expr) {
  const p = await evaluate(`(() => { const el = ${expr}; if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; })()`)
  if (!p) return false
  await clickAt(p.x, p.y)
  return true
}
async function clickText(sel, text) {
  const p = await evaluate(`(() => { const el = Array.from(document.querySelectorAll(${JSON.stringify(sel)})).find((x) => (x.textContent || '').trim() === ${JSON.stringify(text)}); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; })()`)
  if (!p) return { ok: false }
  await clickAt(p.x, p.y)
  return { ok: true }
}
function log(name, value) { console.log(name, JSON.stringify(value)) }

const FIND_STAT = `Array.from(document.querySelectorAll('.uis-canvas .uis-el')).find((e) => (e.textContent || '').includes('12,480'))`
const FIND_BTN = `Array.from(document.querySelectorAll('.uis-canvas .uis-el')).find((e) => e.querySelector('.e-btn'))`
const DOC = `JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1') || '{}')`

await openPanel()
await evaluate(`localStorage.removeItem('dsh-ui-studio:doc:v1')`)
await openPanel()

// —— 1. 画布预设 / 自定义尺寸 ——
log('start', await evaluate(`(() => { const d = ${DOC}; return { w: d.w, h: d.h, canvasW: document.querySelector('.uis-canvas').style.width }; })()`))
await clickText('.uis-pill', '桌面 1440 × 900')
await sleep(700)
log('preset desktop', await evaluate(`(() => { const d = ${DOC}; return { w: d.w, h: d.h, status: document.querySelector('.uis-status').innerText.replace(/\\n/g, ' ').slice(0, 90) }; })()`))
await clickText('.uis-pill', '插件 900 × 640')
await sleep(700)
const custom = await evaluate(`(() => {
  const inputs = Array.from(document.querySelectorAll('.uis-lfoot .uis-num'));
  if (!inputs.length) return { ok: false };
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(inputs[0], '1000');
  inputs[0].dispatchEvent(new Event('input', { bubbles: true }));
  return { ok: true, n: inputs.length };
})()`)
await sleep(700)
log('custom size', { custom, doc: await evaluate(`(() => { const d = ${DOC}; return { w: d.w, h: d.h }; })()`) })
await clickText('.uis-pill', '插件 900 × 640')
await sleep(600)

// —— 2. 主题色：统计卡绑定主色，改主色看是否跟着变 ——
await clickEl(FIND_STAT)
await clickText('.uis-right .uis-chip', '主色')
await sleep(600)
log('theme bind', await evaluate(`(() => { const el = ${FIND_STAT}; const st = document.querySelector('.uis-canvas .e-stat'); return { elbg: el.style.getPropertyValue('--elbg'), computed: getComputedStyle(st).backgroundColor }; })()`))
await evaluate(`(() => {
  const c = document.querySelector('.uis-canvas').getBoundingClientRect();
  for (let fy = 0.55; fy <= 0.97; fy += 0.05) for (let fx = 0.12; fx <= 0.94; fx += 0.05) {
    const x = c.x + c.width * fx, y = c.y + c.height * fy;
    const hit = document.elementFromPoint(x, y);
    if (hit && hit.closest && !hit.closest('.uis-el') && !hit.closest('.uis-selbox') && !hit.closest('.uis-hd')) {
      document.querySelector('.uis-canvas').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: x, clientY: y }));
      return true;
    }
  }
  return false;
})()`)
await sleep(700)
const themeEdit = await evaluate(`(() => {
  const rows = Array.from(document.querySelectorAll('.uis-xrow'));
  const row = rows.find((r) => ((r.querySelector('span') || {}).textContent || '').trim() === '主色');
  if (!row) return { ok: false, why: 'no 主色 row' };
  const hex = row.querySelector('.uis-hex');
  hex.focus();
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(hex, '#00aa66');
  hex.dispatchEvent(new Event('input', { bubbles: true }));
  hex.blur();
  return { ok: true };
})()`)
await sleep(700)
log('theme edit', { themeEdit, applied: await evaluate(`(() => { const d = ${DOC}; const st = document.querySelector('.uis-canvas .e-stat'); return { themeMain: d.theme && d.theme.main, computed: getComputedStyle(st).backgroundColor }; })()`) })

// —— 3. 按钮四态：悬停态改成橙色并预览 ——
await clickEl(FIND_BTN)
await sleep(500)
log('states section', await evaluate(`Array.from(document.querySelectorAll('.uis-right .uis-sect h4')).map((x) => x.textContent.replace(/\\s+/g, ' ').trim())`))
await clickText('.uis-right .uis-mini3 div', '悬停')
await sleep(500)
const hoverColor = await evaluate(`(() => {
  const sect = Array.from(document.querySelectorAll('.uis-right .uis-sect')).find((s) => ((s.querySelector('h4') || {}).textContent || '').includes('按钮四态'));
  if (!sect) return { ok: false, why: 'no 按钮四态' };
  const row = Array.from(sect.querySelectorAll('.uis-xrow')).find((r) => ((r.querySelector('span') || {}).textContent || '').trim() === '背景色');
  if (!row) return { ok: false, why: 'no 背景色 in states' };
  const hex = row.querySelector('.uis-hex');
  hex.focus();
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(hex, '#ff8800');
  hex.dispatchEvent(new Event('input', { bubbles: true }));
  hex.blur();
  return { ok: true };
})()`)
await sleep(800)
log('hover state', { hoverColor, applied: await evaluate(`(() => { const el = ${FIND_BTN}; const btn = el.querySelector('.e-btn'); return { cls: el.className, bg: getComputedStyle(btn).backgroundColor }; })()`) })
await shot('16-app-p2b-canvas.png')
await clickText('.uis-right .uis-mini3 div', '禁用')
await sleep(600)
log('disabled preview', await evaluate(`(() => { const el = ${FIND_BTN}; return { cls: el.className }; })()`))
await shot('17-app-p2b-states.png')
await clickText('.uis-right .uis-mini3 div', '普通')
await sleep(400)

// —— 4. 背景图上传 ——
await evaluate(`(() => {
  const c = document.querySelector('.uis-canvas').getBoundingClientRect();
  for (let fy = 0.62; fy <= 0.97; fy += 0.04) for (let fx = 0.10; fx <= 0.95; fx += 0.04) {
    const x = c.x + c.width * fx, y = c.y + c.height * fy;
    const hit = document.elementFromPoint(x, y);
    if (hit && hit.closest && !hit.closest('.uis-el') && !hit.closest('.uis-selbox') && !hit.closest('.uis-hd')) {
      document.querySelector('.uis-canvas').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: x, clientY: y }));
      return true;
    }
  }
  return false;
})()`)
await sleep(700)
log('upload btn', await clickText('.uis-right .uis-btn', '上传图片'))
await sleep(500)
const root = await cdp.send('DOM.getDocument', { depth: -1 })
const q = await cdp.send('DOM.querySelector', { nodeId: root.root.nodeId, selector: 'input[data-uis-pick="1"]' })
log('file input', { nodeId: q.nodeId })
if (q.nodeId) {
  await cdp.send('DOM.setFileInputFiles', { nodeId: q.nodeId, files: [BGFILE] })
  await sleep(2500)
}
log('bg image', await evaluate(`(() => {
  const d = ${DOC}; const box = document.querySelector('.uis-bgimg');
  return { docSrc: d.bgImg ? String(d.bgImg.src).slice(0, 24) : null, box: !!box, css: box ? getComputedStyle(box).backgroundImage.slice(0, 32) : null, fit: d.bgImg && d.bgImg.fit };
})()`))
await shot('18-app-p2b-bgimage.png')

// —— 5. 刷新后是否都还在 ——
log('saved', await evaluate(`(() => { const d = ${DOC}; const btn = (d.els || []).find((e) => e.kind === 'button'); return { w: d.w, h: d.h, themeMain: d.theme && d.theme.main, hasBgImg: !!(d.bgImg && d.bgImg.src), btnStates: btn && btn.style && btn.style.states ? Object.keys(btn.style.states) : [], hoverBg: btn && btn.style.states && btn.style.states.hover ? btn.style.states.hover.bg : null }; })()`))
await cdp.send('Page.navigate', { url: BASE })
await sleep(9000)
await evaluate(CLOSE_NOTICE)
await sleep(700)
await evaluate(OPEN_PANEL)
await sleep(2200)
log('after reload', await evaluate(`(() => {
  const d = ${DOC}; const box = document.querySelector('.uis-bgimg');
  const stat = document.querySelector('.uis-canvas .e-stat');
  return { themeMain: d.theme && d.theme.main, bgImg: !!box, statBg: stat ? getComputedStyle(stat).backgroundColor : null,
    hoverBg: (() => { const b = (d.els || []).find((e) => e.kind === 'button'); return b && b.style.states && b.style.states.hover ? b.style.states.hover.bg : null })() };
})()`))
cdp.close()
