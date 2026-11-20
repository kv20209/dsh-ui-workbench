// 在真实 DSH Web GUI 里打开「UI 工作台」并截图（骨架 v0.1 验收）。
// 前置：先跑 `node auth-probe.mjs` 生成 auth-cookie.json（复用桌面版持久化 secret）。
// 用法：node shot-app.mjs
import fs from 'node:fs'
import path from 'node:path'

const HERE = import.meta.dirname
const PORT = 9422
const BASE = 'http://127.0.0.1:56118/'
const OUT_DIR = path.join(HERE, 'shots')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const auth = JSON.parse(fs.readFileSync(path.join(HERE, 'auth-cookie.json'), 'utf8'))

async function version() {
  const r = await fetch(`http://127.0.0.1:${PORT}/json/version`)
  return r.json()
}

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
    ws.addEventListener('error', (e) => reject(new Error('ws error ' + e.message)))
    ws.addEventListener('open', () =>
      resolve({
        send(method, params = {}) {
          return new Promise((res, rej) => {
            const mid = ++id
            pending.set(mid, { res, rej })
            ws.send(JSON.stringify({ id: mid, method, params }))
          })
        },
        close() { ws.close() },
      }),
    )
  })
}

async function evaluate(cdp, expression) {
  const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (r.exceptionDetails) throw new Error('page error: ' + JSON.stringify(r.exceptionDetails).slice(0, 400))
  return r.result.value
}

async function shot(cdp, name) {
  const s = await cdp.send('Page.captureScreenshot', { format: 'png' })
  const p = path.join(OUT_DIR, name)
  fs.writeFileSync(p, Buffer.from(s.data, 'base64'))
  console.log('saved', p, fs.statSync(p).size)
}

const v = await version()
console.log('edge', v.Browser)
const target = await newTarget()
const cdp = await connect(target.webSocketDebuggerUrl)
await cdp.send('Page.enable')
await cdp.send('Runtime.enable')
await cdp.send('Network.enable')
await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await cdp.send('Network.setCookie', {
  name: auth.name,
  value: auth.value,
  url: BASE,
  domain: '127.0.0.1',
  path: '/',
  httpOnly: true,
  sameSite: 'Strict',
})
await cdp.send('Page.navigate', { url: BASE })
await sleep(9000)

// 关掉宿主自身的「预览版说明」弹窗，避免遮挡验收截图
const dismissed = await evaluate(cdp, `(() => {
  const btn = Array.from(document.querySelectorAll('button, [role="button"]')).find((el) => (el.textContent || '').trim() === '继续' || (el.textContent || '').trim() === '知道了' || (el.textContent || '').trim() === '我知道了');
  if (!btn) return { ok: false };
  btn.click();
  return { ok: true, text: (btn.textContent || '').trim() };
})()`)
console.log('dismiss', JSON.stringify(dismissed))
await sleep(1200)

const boot = await evaluate(cdp, `(() => ({
  title: document.title,
  text: document.body.innerText.slice(0, 200),
  entries: Array.from(document.querySelectorAll('*'))
    .filter((el) => el.children.length === 0 && (el.textContent || '').trim() === 'UI 工作台')
    .map((el) => { const r = el.getBoundingClientRect(); return { tag: el.tagName, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; }),
}))()`)
console.log('boot', JSON.stringify(boot, null, 1))

const clicked = await evaluate(cdp, `(() => {
  const labels = Array.from(document.querySelectorAll('*')).filter((el) => el.children.length === 0 && (el.textContent || '').trim() === 'UI 工作台');
  const leaf = labels[0];
  if (!leaf) return { ok: false, reason: 'entry-not-found' };
  let node = leaf;
  for (let i = 0; i < 5 && node; i++) {
    if (node.tagName === 'BUTTON' || node.getAttribute('role') === 'button' || (node.className && String(node.className).includes('entry'))) break;
    node = node.parentElement;
  }
  (node || leaf).click();
  return { ok: true, tag: (node || leaf).tagName, cls: String((node || leaf).className).slice(0, 80) };
})()`)
console.log('click', JSON.stringify(clicked))
await sleep(2500)

const panel = await evaluate(cdp, `(() => {
  const t = document.body.innerText;
  return {
    hasBrand: t.includes('UI 工作台'),
    hasSkeleton: t.includes('骨架 v0.1'),
    hasCanvasHint: t.includes('插槽：报表区'),
    hasLeft: t.includes('添加元素') && t.includes('形状'),
    hasRight: t.includes('颜色与背景') && t.includes('点击交互'),
    hasTabs: t.includes('组件') && t.includes('动效库') && t.includes('我的'),
  };
})()`)
console.log('panel', JSON.stringify(panel))
await shot(cdp, '07-app-skeleton.png')

const tabSwitch = await evaluate(cdp, `(() => {
  const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent || '').trim() === '动效库');
  if (!leaf) return { ok: false };
  (leaf.closest('button') || leaf).click();
  return { ok: true };
})()`)
await sleep(1200)
const tabState = await evaluate(cdp, `(() => {
  const t = document.body.innerText;
  return { hasAnimLib: t.includes('搜索动效') || t.includes('进入类'), hasComp: t.includes('添加元素') };
})()`)
console.log('tabSwitch', JSON.stringify(tabSwitch), JSON.stringify(tabState))
await shot(cdp, '08-app-anim-tab.png')

// 未实现按钮必须给可见反馈（避免“点了没反应”）
const backToComp = await evaluate(cdp, `(() => {
  const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent || '').trim() === '组件');
  if (!leaf) return { ok: false };
  (leaf.closest('button') || leaf).click();
  return { ok: true };
})()`)
await sleep(900)
const toastClick = await evaluate(cdp, `(() => {
  const el = Array.from(document.querySelectorAll('*')).find((n) => n.children.length === 0 && (n.textContent || '').trim() === '导出包');
  if (!el) return { ok: false, reason: 'no-export-pill' };
  (el.closest('button') || el).click();
  return { ok: true };
})()`)
await sleep(700)
const toast = await evaluate(cdp, `(() => {
  const t = document.querySelector('.uis-toast');
  return { exists: !!t, text: t ? t.textContent.trim() : null };
})()`)
console.log('backToComp', JSON.stringify(backToComp), 'toastClick', JSON.stringify(toastClick), 'toast', JSON.stringify(toast))
await shot(cdp, '09-app-toast.png')

cdp.close()
