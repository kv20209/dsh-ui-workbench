// 迁移校验：旧 kind=image/slot 读入后是否变成 container（并能在右栏看到「容器填充」）
import fs from 'node:fs'
import path from 'node:path'

const HERE = import.meta.dirname
const PORT = 9422
const BASE = 'http://127.0.0.1:56118/'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const auth = JSON.parse(fs.readFileSync(path.join(HERE, 'auth-cookie.json'), 'utf8'))

async function newTarget() {
  for (const method of ['PUT', 'GET']) {
    const r = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method })
    if (r.ok) return r.json()
  }
}
function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl)
    let id = 0
    const pending = new Map()
    ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data)
      if (m.id && pending.has(m.id)) {
        const { res, rej } = pending.get(m.id)
        pending.delete(m.id)
        m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result)
      }
    })
    ws.addEventListener('error', (e) => reject(new Error('ws ' + e.message)))
    ws.addEventListener('open', () => resolve({
      send(method, params = {}) {
        return new Promise((res, rej) => { const mid = ++id; pending.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })) })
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

async function ev(expression) {
  const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (r.exceptionDetails) throw new Error('page error: ' + JSON.stringify(r.exceptionDetails).slice(0, 400))
  return r.result.value
}
async function openPanel() {
  await cdp.send('Page.navigate', { url: BASE })
  await sleep(9000)
  await ev(`(() => { const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el) => /^(继续|知道了|我知道了)$/.test((el.textContent||'').trim())); if (b) b.click(); return true; })()`)
  await sleep(800)
  await ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); (leaf.closest('button') || leaf).click(); return true; })()`)
  await sleep(2000)
}

await openPanel()
await ev(`(() => { try { localStorage.removeItem('dsh-ui-studio:doc:v1') } catch (e) {} return true })()`)
await openPanel()
// 先加一个元素触发保存，让 store 里有文档
await ev(`(() => { const t = document.querySelector('.uis-lscroll [data-add="rect"]'); t && t.click(); return !!t })()`)
await sleep(1500)
await ev(`(() => {
  const key = 'dsh-ui-studio:doc:v1'
  const d = JSON.parse(localStorage.getItem(key))
  d.els.push({ id: 'el-legacy-img', kind: 'image', name: '旧图片', x: 40, y: 40, w: 120, h: 90, style: { border: '1px dashed #b9c4d6' }, props: {} })
  d.els.push({ id: 'el-legacy-slot', kind: 'slot', name: '旧插槽', x: 200, y: 40, w: 200, h: 100, style: {}, props: {} })
  localStorage.setItem(key, JSON.stringify(d))
  return d.els.length
})()`)
await openPanel()

// 点旧图片元素 → 右栏应出现「容器填充」（说明它已经是容器）
await ev(`(() => {
  const el = document.querySelector('.uis-el[data-el="el-legacy-img"]')
  const r = el.getBoundingClientRect()
  el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: Math.round(r.x + 10), clientY: Math.round(r.y + 10), pointerId: 1 }))
  return true
})()`)
await sleep(700)
const head = await ev(`(() => ({
  heads: Array.from(document.querySelectorAll('.uis-right h4')).map((x) => x.textContent.split('\\n')[0].slice(0, 8)),
  hasFill: !!Array.from(document.querySelectorAll('.uis-right .uis-sect')).find((s) => ((s.querySelector('h4')||{}).textContent||'').indexOf('容器填充') === 0),
  title: (document.querySelector('.uis-rhead') || {}).innerText || '',
}))()`)

// 触发一次保存，看落盘的 kind
await ev(`(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })) })()`)
await sleep(1200)
const saved = await ev(`(() => {
  const d = JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1') || '{}')
  const img = (d.els || []).find((e) => e.id === 'el-legacy-img')
  const slot = (d.els || []).find((e) => e.id === 'el-legacy-slot')
  return { imgKind: img && img.kind, imgFill: img && img.props && img.props.fill, slotKind: slot && slot.kind, slotFill: slot && slot.props && slot.props.fill }
})()`)
console.log('legacy-head', JSON.stringify(head))
console.log('legacy-saved', JSON.stringify(saved))
cdp.close()
