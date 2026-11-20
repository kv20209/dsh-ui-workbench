import fs from 'node:fs'

const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))
const BASE = (cookie.url || 'http://127.0.0.1:60661').replace(/\/$/, '')
const OUT = 'ui-preview/shots/'

const list = await (await fetch('http://127.0.0.1:9422/json/list')).json()
let target = list.find((t) => t.type === 'page')
if (!target) {
  const r = await fetch('http://127.0.0.1:9422/json/new?about:blank', { method: 'PUT' })
  target = await r.json()
}
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((res) => ws.addEventListener('open', res))
let id = 0
const pend = new Map()
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data)
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) }
})
const send = (method, params) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params: params || {} })) })
const evalJs = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })
  if (r.result && r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300))
  return r.result.result.value
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function shot(name, h) {
  const met = await send('Page.getLayoutMetrics')
  const height = h || Math.min(1300, Math.ceil(met.result.cssContentSize.height))
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1600, height: Math.max(900, height), scale: 1 } })
  fs.writeFileSync(OUT + name, Buffer.from(r.result.data, 'base64'))
  console.log('saved', name, height)
}

await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Network.enable')
await send('Network.setCookie', { name: cookie.name, value: cookie.value, url: cookie.url || (BASE + '/'), path: '/', httpOnly: true })
await send('Page.navigate', { url: BASE + '/?t=' + Date.now() })
await sleep(4500)
if (process.env.RESET_DOC === '1') {
  await evalJs("(() => { try { localStorage.clear(); sessionStorage.clear(); } catch (e) {} ; return 'cleared' })()")
  await send('Page.reload', { ignoreCache: true })
  await sleep(4500)
  console.log('reset doc:', await evalJs("(() => { try { return Object.keys(localStorage).join(',') } catch (e) { return 'n/a' } })()"))
}

console.log('page:', await evalJs('({ title: document.title, href: location.href, text: document.body.innerText.slice(0,120) })'))
console.log('open panel:', await evalJs(`(() => {
  const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'UI 工作台')
  if (!b) return 'no-btn'
  b.click(); return 'ok'
})()`))
await sleep(2500)

console.log('tab presets:', await evalJs(`(() => {
  const t = [...document.querySelectorAll('.uis-tab')].find(x => x.textContent.trim() === '预设')
  if (!t) return 'no-tab:' + [...document.querySelectorAll('.uis-tab')].map(x=>x.textContent.trim()).join('|')
  t.click(); return 'ok'
})()`))
await sleep(900)
console.log('preset cards:', await evalJs(`(() => {
  const c = [...document.querySelectorAll('.uis-pcard')]
  return { total: c.length, names: c.map(x => x.querySelector('b') ? x.querySelector('b').textContent : x.textContent.slice(0,8)).slice(0, 12), groups: [...document.querySelectorAll('.uis-sub')].map(x => x.textContent.slice(0, 12)) }
})()`))
await shot('42-v11-presets.png', 1000)

console.log('add dashboard:', await evalJs(`(() => {
  const c = [...document.querySelectorAll('.uis-pcard')].find(x => (x.querySelector('b')||{}).textContent === '数据看板')
  if (!c) return 'no-card'
  c.click(); return 'ok'
})()`))
await sleep(1200)
console.log('after add:', await evalJs(`(() => ({ els: document.querySelectorAll('.uis-el').length, tip: (document.querySelector('.uis-tip')||{}).textContent || '' }))()`))
await shot('43-v11-preset-dashboard.png', 1000)

// 详情页预设
await evalJs(`(() => {
  const c = [...document.querySelectorAll('.uis-pcard')].find(x => (x.querySelector('b')||{}).textContent === '详情页')
  if (!c) return 'no-card'
  c.click()
  return 'ok'
})()`)
await new Promise(r => setTimeout(r, 800))
console.log('detail add:', await evalJs(`({
  els: document.querySelectorAll('.uis-el').length,
  tabs: [...document.querySelectorAll('.uis-pagetab')].map(x => x.textContent)
})`))
await shot('46-v11-preset-detail.png', 1000)

console.log('new modal:', await evalJs(`(() => {
  const b = [...document.querySelectorAll('.uis-pagetab.add')].find(x => x.textContent.includes('新建弹窗'))
  if (!b) return 'no-btn'
  b.click(); return 'ok'
})()`))
await sleep(1200)
console.log('modal state:', await evalJs(`(() => ({
  banner: (document.querySelector('.uis-modalbanner')||{}).textContent || '',
  tabs: [...document.querySelectorAll('.uis-pagetab')].map(x=>x.textContent.trim()),
  els: document.querySelectorAll('.uis-el').length
}))()`))
await shot('44-v11-modal-new.png', 1000)

console.log('modal preset:', await evalJs(`(() => {
  const t = [...document.querySelectorAll('.uis-tab')].find(x => x.textContent.trim() === '预设')
  if (t) t.click()
  return 'ok'
})()`))
await sleep(600)
console.log('add confirm preset:', await evalJs(`(() => {
  const c = [...document.querySelectorAll('.uis-pcard')].find(x => (x.querySelector('b')||{}).textContent === '确认弹窗')
  if (!c) return 'no-card'
  c.click(); return 'ok'
})()`))
await sleep(1200)
console.log('modal after preset:', await evalJs(`(() => ({ els: document.querySelectorAll('.uis-el').length, tip: (document.querySelector('.uis-tip')||{}).textContent || '' }))()`))
await shot('45-v11-modal-preset.png', 1000)

console.log('link card modal option:', await evalJs(`(() => {
  const els = [...document.querySelectorAll('.uis-el')]
  if (!els.length) return 'no-el'
  els[els.length - 1].dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: 100, clientY: 100, button: 0 }))
  els[els.length - 1].dispatchEvent(new MouseEvent('mouseup', { bubbles: true, clientX: 100, clientY: 100, button: 0 }))
  return 'clicked'
})()`))
await sleep(800)
console.log('seg options:', await evalJs(`(() => {
  const txt = document.body.innerText
  return { hasModal: txt.includes('打开弹窗'), hasAuto: txt.includes('本页自动跳转') }
})()`))
ws.close()
