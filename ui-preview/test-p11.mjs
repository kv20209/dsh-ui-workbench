// P11 验收：整体内部成员可单独选中 / 拖动 / 删除 / Esc 退出 / 刷新保持。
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
  if (r.exceptionDetails) throw new Error('page error: ' + JSON.stringify(r.exceptionDetails).slice(0, 600))
  return r.result.value
}

async function shot(name) {
  const s = await cdp.send('Page.captureScreenshot', { format: 'png' })
  fs.writeFileSync(path.join(OUT, name), Buffer.from(s.data, 'base64'))
  console.log('saved', name)
}

async function openPanel() {
  await cdp.send('Page.navigate', { url: BASE })
  await sleep(9000)
  await evaluate(`(() => {
    const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el) => /^(继续|知道了|我知道了)$/.test((el.textContent || '').trim()));
    if (b) b.click();
    return true;
  })()`)
  await sleep(800)
  await evaluate(`(() => {
    const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent || '').trim() === 'UI 工作台');
    (leaf.closest('button') || leaf).click();
    return true;
  })()`)
  await sleep(2200)
}

async function mouse(type, x, y) {
  await cdp.send('Input.dispatchMouseEvent', {
    type, x: Math.round(x), y: Math.round(y),
    button: type === 'mouseMoved' ? 'none' : 'left',
    buttons: type === 'mouseReleased' ? 0 : 1,
    clickCount: 1,
  })
}

const KEY = (key, opts = '') => `window.dispatchEvent(new KeyboardEvent('keydown',{key:'${key}',bubbles:true,${opts}}))`
const count = `document.querySelectorAll('.uis-canvas > .uis-el').length`
const FIND_STAT = `Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).find((e) => !e.classList.contains('is-kid') && (e.textContent || '').includes('活跃用户'))`
const FIND_CHART = `Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).find((e) => !e.classList.contains('is-kid') && (e.textContent || '').includes('近 7 日趋势'))`

async function centerOf(expr) {
  return evaluate(`(() => { const el = ${expr}; if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x + r.width/2), y: Math.round(r.y + r.height/2) }; })()`)
}

await openPanel()
await evaluate(`(() => { try { localStorage.removeItem('dsh-ui-studio:doc:v1'); } catch (e) {} return true; })()`)
await openPanel()

console.log('before', JSON.stringify({ count: await evaluate(count) }))

// ── 1. 绑定两个元素成一个整体 ──
for (const expr of [FIND_STAT, FIND_CHART]) {
  const c = await centerOf(expr)
  await evaluate(`(() => { const el = ${expr}; el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: ${c.x}, clientY: ${c.y}, button: 0, shiftKey: true })); window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); return true; })()`)
  await sleep(300)
}
await evaluate(KEY('g', 'ctrlKey:true'))
await sleep(600)

const bound = await evaluate(`(() => {
  const g = Array.from(document.querySelectorAll('.uis-canvas > .uis-el.is-group'))[0];
  const d = JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1') || '{}');
  return { has: !!g, count: document.querySelectorAll('.uis-canvas > .uis-el').length, kids: g ? g.querySelectorAll('.uis-el.is-kid').length : 0, docCount: (d.els || []).length };
})()`)
console.log('bound', JSON.stringify(bound))

// ── 2. 双击整体 → 进入 ──
const gCenter = await centerOf(`document.querySelector('.uis-canvas > .uis-el.is-group')`)
await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: gCenter.x, y: gCenter.y, button: 'left', buttons: 1, clickCount: 1 })
await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: gCenter.x, y: gCenter.y, button: 'left', buttons: 0, clickCount: 1 })
await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: gCenter.x, y: gCenter.y, button: 'left', buttons: 1, clickCount: 2 })
await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: gCenter.x, y: gCenter.y, button: 'left', buttons: 0, clickCount: 2 })
await sleep(700)

const entered = await evaluate(`(() => {
  const g = document.querySelector('.uis-canvas > .uis-el.is-group');
  const kids = g ? Array.from(g.querySelectorAll('.uis-el.is-kid')) : [];
  return { entered: g ? g.classList.contains('is-entered') : false, kids: kids.length,
    live: kids.filter((k) => k.classList.contains('is-live')).length,
    tip: (document.querySelector('.uis-toast') || {}).textContent };
})()`)
console.log('entered', JSON.stringify(entered))

// ── 3. 点整体里的第一个成员 → 单独选中 ──
const kidCenter = await centerOf(`(() => { const g = document.querySelector('.uis-canvas > .uis-el.is-group'); return g ? g.querySelector('.uis-el.is-kid') : null; })()`)
await mouse('mousePressed', kidCenter.x, kidCenter.y)
await mouse('mouseReleased', kidCenter.x, kidCenter.y)
await sleep(500)

const kidSel = await evaluate(`(() => {
  const g = document.querySelector('.uis-canvas > .uis-el.is-group');
  const selKid = g ? g.querySelector('.uis-el.is-kid.is-kid-sel') : null;
  const box = document.querySelector('.uis-selbox');
  const title = document.querySelector('.uis-rhead, .rhead, .uis-rhead h3');
  const heads = Array.from(document.querySelectorAll('.uis-right h4, .rbody h4')).slice(0, 3).map((x) => x.textContent);
  return { kidSel: !!selKid, kidId: selKid ? selKid.getAttribute('data-el') : null,
    boxRect: box ? [Math.round(box.getBoundingClientRect().x), Math.round(box.getBoundingClientRect().y)] : null,
    heads };
})()`)
console.log('kid-select', JSON.stringify(kidSel))
await shot('43-app-p11-kid-select.png')

// ── 4. 拖动这个成员 ──
const before = await evaluate(`(() => { const d = JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1') || '{}'); const g = (d.els || []).find((e) => e.kind === 'group'); return { group: g ? [g.x, g.y] : null, kid: g ? [g.props.kids[0].x, g.props.kids[0].y] : null }; })()`)
await mouse('mousePressed', kidCenter.x, kidCenter.y)
await mouse('mouseMoved', kidCenter.x + 40, kidCenter.y + 24)
await mouse('mouseMoved', kidCenter.x + 60, kidCenter.y + 36)
await mouse('mouseReleased', kidCenter.x + 60, kidCenter.y + 36)
await sleep(1200)
const after = await evaluate(`(() => { const d = JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1') || '{}'); const g = (d.els || []).find((e) => e.kind === 'group'); return { group: g ? [g.x, g.y] : null, kid: g ? [g.props.kids[0].x, g.props.kids[0].y] : null }; })()`)
console.log('kid-drag', JSON.stringify({ before, after }))

// ── 5. Esc 退出整体 ──
await evaluate(KEY('Escape'))
await sleep(500)
const exited = await evaluate(`(() => { const g = document.querySelector('.uis-canvas > .uis-el.is-group'); const sel = document.querySelector('.uis-selbox'); return { entered: g ? g.classList.contains('is-entered') : false, hasSel: !!sel }; })()`)
console.log('esc', JSON.stringify(exited))

// ── 6. 再进一次，删掉成员 ──
const gCenter2 = await centerOf(`document.querySelector('.uis-canvas > .uis-el.is-group')`)
await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: gCenter2.x, y: gCenter2.y, button: 'left', buttons: 1, clickCount: 1 })
await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: gCenter2.x, y: gCenter2.y, button: 'left', buttons: 0, clickCount: 1 })
await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: gCenter2.x, y: gCenter2.y, button: 'left', buttons: 1, clickCount: 2 })
await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: gCenter2.x, y: gCenter2.y, button: 'left', buttons: 0, clickCount: 2 })
await sleep(600)
const kc2 = await centerOf(`(() => { const g = document.querySelector('.uis-canvas > .uis-el.is-group'); return g ? g.querySelector('.uis-el.is-kid') : null; })()`)
await mouse('mousePressed', kc2.x, kc2.y)
await mouse('mouseReleased', kc2.x, kc2.y)
await sleep(400)
await evaluate(KEY('Delete'))
await sleep(900)
const afterDel = await evaluate(`(() => {
  const d = JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1') || '{}');
  const g = (d.els || []).find((e) => e.kind === 'group');
  return { kids: g ? g.props.kids.length : 0, count: (d.els || []).length, tip: (document.querySelector('.uis-toast') || {}).textContent };
})()`)
console.log('kid-delete', JSON.stringify(afterDel))

// ── 7. 刷新后保持 ──
await openPanel()
const reload = await evaluate(`(() => {
  const d = JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1') || '{}');
  const g = (d.els || []).find((e) => e.kind === 'group');
  return { kids: g ? g.props.kids.length : 0, count: document.querySelectorAll('.uis-canvas > .uis-el').length, kidPos: g ? [g.props.kids[0].x, g.props.kids[0].y] : null };
})()`)
console.log('reload', JSON.stringify(reload))
await shot('44-app-p11-kid-after.png')

console.log('done')
cdp.close()
