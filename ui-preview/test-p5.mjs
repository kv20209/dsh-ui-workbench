import fs from 'node:fs'
import path from 'node:path'
const HERE = import.meta.dirname
const BASE = 'http://127.0.0.1:56118/'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const auth = JSON.parse(fs.readFileSync(path.join(HERE, 'auth-cookie.json'), 'utf8'))

const target = async () => {
  const r = await fetch('http://127.0.0.1:9422/json/new?about:blank', { method: 'PUT' })
  const t = await r.json()
  const ws = new WebSocket(t.webSocketDebuggerUrl)
  let id = 0
  const pend = new Map()
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data)
    if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p[1](new Error(JSON.stringify(m.error))) : p[0](m.result) }
  })
  await new Promise((res) => ws.addEventListener('open', res))
  const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pend.set(mid, [res, rej]); ws.send(JSON.stringify({ id: mid, method, params })) })
  const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 700)); return r.result.value }
  return { ws, send, ev }
}

const app = await target()
await app.send('Page.enable'); await app.send('Runtime.enable'); await app.send('Network.enable')
await app.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await app.send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })
await app.send('Page.navigate', { url: BASE }); await sleep(9000)
await app.ev(`(() => { localStorage.removeItem('dsh-ui-studio:doc:v1'); location.reload(); return 1 })()`)
await sleep(6500)
await app.ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); if (leaf) (leaf.closest('button') || leaf).click(); return 1 })()`)
await sleep(2200)
const shot = async (n) => { const s = await app.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(HERE, 'shots', n), Buffer.from(s.data, 'base64')); console.log('saved', n) }
const dump = (l, e) => app.ev(e).then((v) => console.log(l, JSON.stringify(v)))
const mouse = async (type, x, y, clickCount = 1) => app.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount, buttons: type === 'mousePressed' ? 1 : 0 })

const centerOf = (sel) => app.ev(`(() => { const el = ${sel}; if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.left + r.width/2), y: Math.round(r.top + r.height/2) } })()`)

// 1) 双击按钮改字
let p = await centerOf(`Array.from(document.querySelectorAll('.uis-canvas .uis-el')).find(e=>e.querySelector('.e-btn'))`)
console.log('btn center', JSON.stringify(p))
await mouse('mouseMoved', p.x, p.y, 0)
await mouse('mousePressed', p.x, p.y, 1); await mouse('mouseReleased', p.x, p.y, 1)
await mouse('mousePressed', p.x, p.y, 2); await mouse('mouseReleased', p.x, p.y, 2)
await sleep(700)
await dump('editor', `(() => { const i = document.querySelector('.uis-edit'); return i ? { top: i.style.top, left: i.style.left, w: i.style.width, val: i.value } : null })()`)
await shot('32-app-p5-inline-edit.png')
await app.ev(`(() => {
  const i = document.querySelector('.uis-edit'); if (!i) return false
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
  i.focus(); setter.call(i, '下载报表')
  i.dispatchEvent(new Event('input', { bubbles: true }))
  i.blur()
  return true
})()`)
await sleep(800)
await dump('after-edit', `(() => {
  const b = document.querySelector('.uis-canvas .e-btn')
  const d = JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1') || '{}')
  const btn = (d.els||[]).find(e=>e.kind==='button')
  return { dom: b ? b.textContent.trim() : null, prop: btn && btn.props && btn.props.text }
})()`)

// 2) 右栏改区块标题的主标题
p = await centerOf(`Array.from(document.querySelectorAll('.uis-canvas .uis-el')).find(e=>e.querySelector('.e-h2'))`)
await mouse('mouseMoved', p.x, p.y, 0)
await mouse('mousePressed', p.x, p.y, 1); await mouse('mouseReleased', p.x, p.y, 1)
await sleep(600)
await dump('h2-panel', `(() => { const rows = Array.from(document.querySelectorAll('.uis-xrow')); const r = rows.find(x=>/主标题/.test(x.textContent)); return r ? r.textContent : null })()`)
await app.ev(`(() => {
  const rows = Array.from(document.querySelectorAll('.uis-xrow'))
  const r = rows.find(x => /主标题/.test(x.textContent)); if (!r) return false
  const i = r.querySelector('input.uis-tin'); if (!i) return false
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
  i.focus(); setter.call(i, '经营概览'); i.dispatchEvent(new Event('input', { bubbles: true })); i.blur()
  return true
})()`)
await sleep(700)
await dump('h2-dom', `(() => { const n = document.querySelector('.uis-canvas .e-h2 b'); return n ? n.textContent : null })()`)

// 3) 拆标题栏
p = await centerOf(`Array.from(document.querySelectorAll('.uis-canvas .uis-el')).find(e=>e.querySelector('.e-head'))`)
await mouse('mouseMoved', p.x, p.y, 0)
await mouse('mousePressed', p.x, p.y, 1); await mouse('mouseReleased', p.x, p.y, 1)
await sleep(700)
await dump('explode-btn', `(() => { const b = Array.from(document.querySelectorAll('button')).find(x=>x.textContent.trim()==='拆成零件'); return b ? 'yes' : 'no' })()`)
const before = await app.ev(`document.querySelectorAll('.uis-canvas .uis-el').length`)
await app.ev(`(() => { const b = Array.from(document.querySelectorAll('button')).find(x=>x.textContent.trim()==='拆成零件'); if (b) b.click(); return !!b })()`)
await sleep(900)
await dump('after-explode', `(() => ({
  before: ${before},
  after: document.querySelectorAll('.uis-canvas .uis-el').length,
  hasHead: !!document.querySelector('.uis-canvas .e-head'),
  texts: Array.from(document.querySelectorAll('.uis-canvas .e-text')).map(e=>e.textContent.trim()).slice(0,10)
}))()`)
await shot('33-app-p5-exploded.png')

// 4) 撤销回组合件
await app.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'z', code: 'KeyZ', windowsVirtualKeyCode: 90, modifiers: 2 })
await app.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'z', code: 'KeyZ', windowsVirtualKeyCode: 90, modifiers: 2 })
await sleep(900)
await dump('after-undo', `(() => ({
  els: document.querySelectorAll('.uis-canvas .uis-el').length,
  hasHead: !!document.querySelector('.uis-canvas .e-head')
}))()`)

// 5) 刷新持久
await app.send('Page.reload'); await sleep(7000)
await app.ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); if (leaf) (leaf.closest('button') || leaf).click(); return 1 })()`)
await sleep(2200)
await dump('after-reload', `(() => ({
  btn: (document.querySelector('.uis-canvas .e-btn')||{}).textContent,
  h2: (document.querySelector('.uis-canvas .e-h2 b')||{}).textContent
}))()`)
app.ws.close()
