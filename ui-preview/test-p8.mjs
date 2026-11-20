// P8 验收：右键菜单（复制/粘贴/绑定/解绑/层级/对齐）+ 快捷键 + 多选整体拖动 + 图层去锁。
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

async function mouse(type, x, y, modifiers = 0) {
  await cdp.send('Input.dispatchMouseEvent', {
    type,
    x: Math.round(x),
    y: Math.round(y),
    button: type === 'mouseMoved' ? 'none' : 'left',
    buttons: type === 'mouseReleased' ? 0 : 1,
    clickCount: 1,
    modifiers,
  })
}

const KEY = (key, opts = '') => `window.dispatchEvent(new KeyboardEvent('keydown',{key:'${key}',bubbles:true,${opts}}))`

await openPanel()
await evaluate(`(() => { try { localStorage.removeItem('dsh-ui-studio:doc:v1'); } catch (e) {} return true; })()`)
await openPanel()

const count = `document.querySelectorAll('.uis-canvas > .uis-el').length`
const FIND_STAT = `Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).find((e) => !e.classList.contains('is-kid') && (e.textContent || '').includes('活跃用户'))`
const FIND_CHART = `Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).find((e) => !e.classList.contains('is-kid') && (e.textContent || '').includes('近 7 日趋势'))`
const FIND_BTN = `Array.from(document.querySelectorAll('.uis-canvas > .uis-el')).find((e) => e.querySelector('.e-btn'))`

async function centerOf(expr) {
  return evaluate(`(() => {
    const el = ${expr};
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
  })()`)
}

console.log('before', JSON.stringify({ count: await evaluate(count) }))

// ── 1. 右键菜单 ──
const pBtn = await centerOf(FIND_BTN)
await evaluate(`(() => {
  const el = ${FIND_BTN};
  const r = el.getBoundingClientRect();
  el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: Math.round(r.x + r.width / 2), clientY: Math.round(r.y + r.height / 2), button: 2 }));
  return true;
})()`)
await sleep(400)

const menuInfo = await evaluate(`(() => {
  const m = document.querySelector('.uis-menu');
  if (!m) return { open: false };
  const r = m.getBoundingClientRect();
  return { open: true, items: Array.from(m.querySelectorAll('.mi')).map((x) => x.innerText.replace(/\\n/g, ' ')), head: (m.querySelector('.mt') || {}).innerText,
    rect: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)],
    view: [innerWidth, innerHeight], inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight };
})()`)
console.log('menu', JSON.stringify(menuInfo))
await shot('37-app-p8-menu.png')

// ── 2. 复制 → Ctrl+V → 元素数 +1 ──
await evaluate(`(() => {
  const it = Array.from(document.querySelectorAll('.uis-menu .mi')).find((x) => x.innerText.startsWith('复制'));
  it.click();
  return true;
})()`)
await sleep(300)
await evaluate(KEY('v', 'ctrlKey:true'))
await sleep(600)
const afterPaste = await evaluate(`(() => {
  const list = Array.from(document.querySelectorAll('.uis-canvas > .uis-el'));
  return { count: ${count}, last: list.length ? list[list.length - 1].getAttribute('data-el') : null };
})()`)
console.log('after paste', JSON.stringify(afterPaste))

// ── 3. 撤销粘贴 ──
await evaluate(KEY('z', 'ctrlKey:true'))
await sleep(500)
console.log('after undo', JSON.stringify({ count: await evaluate(count) }))

// ── 4. 多选（Shift 点两下）→ 拖其中一个 → 两个一起动 ──
const pStat = await centerOf(FIND_STAT)
const pChart = await centerOf(FIND_CHART)
for (const p of [pStat, pChart]) {
  await mouse('mousePressed', p.x, p.y, 8)
  await sleep(90)
  await mouse('mouseReleased', p.x, p.y, 8)
  await sleep(300)
}
const posBefore = await evaluate(`(() => {
  const a = ${FIND_STAT}, b = ${FIND_CHART};
  return { stat: [a.style.left, a.style.top], chart: [b.style.left, b.style.top], msel: document.querySelectorAll('.uis-canvas .uis-el.is-msel').length };
})()`)
console.log('multi before drag', JSON.stringify(posBefore))

const pDrag = await centerOf(FIND_STAT)
await mouse('mousePressed', pDrag.x, pDrag.y)
await sleep(150)
await mouse('mouseMoved', pDrag.x + 30, pDrag.y + 24)
await sleep(120)
await mouse('mouseMoved', pDrag.x + 60, pDrag.y + 48)
await sleep(150)
await mouse('mouseReleased', pDrag.x + 60, pDrag.y + 48)
await sleep(600)

const posAfter = await evaluate(`(() => {
  const a = ${FIND_STAT}, b = ${FIND_CHART};
  return { stat: [a.style.left, a.style.top], chart: [b.style.left, b.style.top], status: (document.querySelector('.uis-status') || {}).innerText.replace(/\\n/g, ' | ') };
})()`)
console.log('multi after drag', JSON.stringify(posAfter))
await shot('38-app-p8-multidrag.png')

// ── 5. Ctrl+Shift+] 置顶（当前选中=统计卡）──
await evaluate(KEY(']', 'ctrlKey:true,shiftKey:true'))
await sleep(400)
const topAfter = await evaluate(`(() => {
  const list = Array.from(document.querySelectorAll('.uis-canvas > .uis-el'));
  const selEl = document.querySelector('.uis-canvas .uis-el.is-sel');
  return { last: list.length ? list[list.length - 1].getAttribute('data-el') : null, sel: selEl ? selEl.getAttribute('data-el') : null };
})()`)
console.log('after bring front', JSON.stringify(topAfter))

// ── 6. Ctrl+G 绑定 → 右键整体 → 解绑 ──
await evaluate(KEY('g', 'ctrlKey:true'))
await sleep(600)
const grouped = await evaluate(`(() => ({ count: ${count}, hasGroup: !!document.querySelector('.uis-canvas > .uis-el[data-el^="g_"]') }))()`)
console.log('after ctrl+g', JSON.stringify(grouped))

await evaluate(`(() => {
  const g = document.querySelector('.uis-canvas > .uis-el[data-el^="g_"]');
  const r = g.getBoundingClientRect();
  g.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: Math.round(r.x + 20), clientY: Math.round(r.y + 20), button: 2 }));
  return true;
})()`)
await sleep(350)
const groupMenu = await evaluate(`(() => Array.from(document.querySelectorAll('.uis-menu .mi')).map((x) => x.innerText.replace(/\\n/g, ' ')))()`)
console.log('group menu', JSON.stringify(groupMenu))
await evaluate(`(() => {
  const it = Array.from(document.querySelectorAll('.uis-menu .mi')).find((x) => x.innerText.startsWith('解绑'));
  if (it) it.click();
  return true;
})()`)
await sleep(600)
console.log('after ungroup', JSON.stringify({ count: await evaluate(count), hasGroup: await evaluate(`!!document.querySelector('.uis-canvas > .uis-el[data-el^="g_"]')`) }))

// ── 7. 图层：无锁、眼睛在首位、底部工具条 ──
await evaluate(`(() => {
  const t = Array.from(document.querySelectorAll('.uis-tab')).find((x) => (x.textContent || '').includes('图层'));
  if (t) t.click();
  return true;
})()`)
await sleep(600)
const layerInfo = await evaluate(`(() => {
  const row = document.querySelector('.uis-lrow');
  return {
    rows: document.querySelectorAll('.uis-lrow').length,
    locks: document.querySelectorAll('[data-lay-act="lock"]').length,
    firstChild: row ? row.firstElementChild.getAttribute('data-lay-act') : null,
    bar: Array.from(document.querySelectorAll('.uis-laybar button')).map((b) => b.textContent.trim()),
    lockedClass: document.querySelectorAll('.is-locked').length,
  };
})()`)
console.log('layers', JSON.stringify(layerInfo))

cdp.close()
console.log('done')
