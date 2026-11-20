// P6 验收：Shift 多选 → 绑定成一个整体 → 整体拖动/缩放 → 解绑 → 刷新。截图 34。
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

await openPanel()

// 从干净文档开始
await evaluate(`(() => { try { localStorage.removeItem('dsh-ui-studio:doc:v1'); } catch (e) {} return true; })()`)
await openPanel()

const FIND_STAT = `Array.from(document.querySelectorAll('.uis-canvas .uis-el')).find((e) => !e.classList.contains('is-kid') && (e.textContent || '').includes('活跃用户'))`
const FIND_CHART = `Array.from(document.querySelectorAll('.uis-canvas .uis-el')).find((e) => !e.classList.contains('is-kid') && (e.textContent || '').includes('近 7 日趋势'))`

async function centerOf(expr) {
  return evaluate(`(() => {
    const el = ${expr};
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
  })()`)
}

const before = await evaluate(`(() => ({ count: document.querySelectorAll('.uis-canvas > .uis-el').length }))()`)
console.log('before', JSON.stringify(before))

// Shift + 点击统计卡、柱状图
const pStat = await centerOf(FIND_STAT)
const pChart = await centerOf(FIND_CHART)
if (!pStat || !pChart) throw new Error('找不到统计卡或柱状图')

for (const p of [pStat, pChart]) {
  await mouse('mousePressed', p.x, p.y, 8)
  await sleep(90)
  await mouse('mouseReleased', p.x, p.y, 8)
  await sleep(350)
}

const multiState = await evaluate(`(() => {
  const ms = document.querySelectorAll('.uis-canvas .uis-el.is-msel').length;
  const bind = Array.from(document.querySelectorAll('.uis-right *')).find((el) => (el.textContent || '').trim() === '绑定成一个整体');
  return { msel: ms, hasBind: !!bind, head: (document.querySelector('.uis-rhead') || {}).innerText };
})()`)
console.log('multi', JSON.stringify(multiState))

await evaluate(`(() => {
  const b = Array.from(document.querySelectorAll('.uis-right *')).find((el) => (el.textContent || '').trim() === '绑定成一个整体');
  if (b) b.click();
  return true;
})()`)
await sleep(700)

const bound = await evaluate(`(() => {
  const g = document.querySelector('.uis-canvas > .uis-el[data-el^="g_"]');
  return {
    count: document.querySelectorAll('.uis-canvas > .uis-el').length,
    hasGroup: !!g,
    kids: g ? g.querySelectorAll('.is-kid').length : 0,
    groupStyle: g ? { left: g.style.left, top: g.style.top, width: g.style.width, height: g.style.height } : null,
    kidRects: g ? Array.from(g.querySelectorAll('.is-kid')).map((k) => ({ left: k.style.left, top: k.style.top, width: k.style.width })) : [],
    head: (document.querySelector('.uis-rhead') || {}).innerText,
    status: (document.querySelector('.uis-status') || {}).innerText.replace(/\\n/g, ' | '),
  };
})()`)
console.log('bound', JSON.stringify(bound))
await shot('34-app-p6-bound.png')

// 整体拖动
const gRect = await evaluate(`(() => {
  const g = document.querySelector('.uis-canvas > .uis-el[data-el^="g_"]');
  const r = g.getBoundingClientRect();
  return { x: Math.round(r.x + 12), y: Math.round(r.y + 12) };
})()`)
await mouse('mousePressed', gRect.x, gRect.y)
await sleep(120)
await mouse('mouseMoved', gRect.x + 20, gRect.y + 16)
await sleep(120)
await mouse('mouseMoved', gRect.x + 40, gRect.y + 32)
await sleep(150)
await mouse('mouseReleased', gRect.x + 40, gRect.y + 32)
await sleep(600)

const moved = await evaluate(`(() => {
  const g = document.querySelector('.uis-canvas > .uis-el[data-el^="g_"]');
  return { left: g.style.left, top: g.style.top,
    kid: Array.from(g.querySelectorAll('.is-kid')).map((k) => k.style.left + ',' + k.style.top) };
})()`)
console.log('after drag', JSON.stringify(moved))

// 整体缩放（右下控点）
const handle = await evaluate(`(() => {
  const h = document.querySelector('.uis-hd[data-d="se"]');
  if (!h) return null;
  const r = h.getBoundingClientRect();
  return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
})()`)
console.log('handle', JSON.stringify(handle))
if (handle) {
  await mouse('mousePressed', handle.x, handle.y)
  await sleep(120)
  await mouse('mouseMoved', handle.x + 20, handle.y + 12)
  await sleep(120)
  await mouse('mouseMoved', handle.x + 40, handle.y + 24)
  await sleep(150)
  await mouse('mouseReleased', handle.x + 40, handle.y + 24)
  await sleep(600)
}

const scaled = await evaluate(`(() => {
  const g = document.querySelector('.uis-canvas > .uis-el[data-el^="g_"]');
  return { width: g.style.width, height: g.style.height,
    kid0: g.querySelector('.is-kid').style.width,
    lab: (document.querySelector('.uis-selbox .lbl') || {}).innerText };
})()`)
console.log('after resize', JSON.stringify(scaled))

// 解绑
await evaluate(`(() => {
  const b = Array.from(document.querySelectorAll('.uis-right *')).find((el) => (el.textContent || '').trim() === '解绑（拆回单个元素）');
  if (b) b.click();
  return true;
})()`)
await sleep(700)

const unbound = await evaluate(`(() => ({
  count: document.querySelectorAll('.uis-canvas > .uis-el').length,
  hasGroup: !!document.querySelector('.uis-canvas > .uis-el[data-el^="g_"]'),
  status: (document.querySelector('.uis-status') || {}).innerText.replace(/\\n/g, ' | '),
}))()`)
console.log('unbound', JSON.stringify(unbound))

// 刷新持久
await openPanel()
const afterReload = await evaluate(`(() => ({
  count: document.querySelectorAll('.uis-canvas > .uis-el').length,
  bad: Array.from(document.querySelectorAll('.uis-canvas .uis-el')).filter((e) => /NaN/.test((e.getAttribute('style') || ''))).length,
}))()`)
console.log('after reload', JSON.stringify(afterReload))

cdp.close()
console.log('done')
