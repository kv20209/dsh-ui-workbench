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
  const prompts = ['fadeUp', '库测试动效', '900']
  let pi = 0
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data)
    if (m.method === 'Page.javascriptDialogOpening') {
      const answer = prompts[pi++] || ''
      ws.send(JSON.stringify({ id: ++id, method: 'Page.handleJavaScriptDialog', params: { accept: true, promptText: answer } }))
    }
    if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p[1](new Error(JSON.stringify(m.error))) : p[0](m.result) }
  })
  await new Promise((res) => ws.addEventListener('open', res))
  const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pend.set(mid, [res, rej]); ws.send(JSON.stringify({ id: mid, method, params })) })
  const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 600)); return r.result.value }
  return { ws, send, ev }
}

const app = await target()
await app.send('Page.enable'); await app.send('Runtime.enable'); await app.send('Network.enable')
await app.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await app.send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })
await app.send('Page.navigate', { url: BASE }); await sleep(9000)
await app.ev(`(() => { const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el) => /^(继续|知道了|我知道了)$/.test((el.textContent||'').trim())); if (b) b.click(); return 1 })()`)
await sleep(400)
await app.ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); if (leaf) (leaf.closest('button') || leaf).click(); return 1 })()`)
await sleep(2200)
const shot = async (n) => { const s = await app.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(HERE, 'shots', n), Buffer.from(s.data, 'base64')); console.log('saved', n) }
const dump = (label, expr) => app.ev(expr).then((v) => console.log(label, JSON.stringify(v)))

// 重置到默认文档，避免上一次测试残留
await app.ev(`(() => { localStorage.removeItem('dsh-ui-studio:doc:v1'); location.reload(); return 1 })()`)
await sleep(6000)
await app.ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); if (leaf) (leaf.closest('button') || leaf).click(); return 1 })()`)
await sleep(2200)

// 打开动效库
await dump('tabs', `Array.from(document.querySelectorAll('.uis-tab')).map(e=>e.textContent)`)
await app.ev(`(() => { const t = Array.from(document.querySelectorAll('.uis-tab')).find(e=>e.textContent.trim()==='动效库'); if (t) t.click(); return !!t })()`)
await sleep(800)
await dump('library', `(() => ({
  cards: document.querySelectorAll('.uis-anim').length,
  heads: Array.from(document.querySelectorAll('.uis-lscroll .uis-h')).map(e=>e.textContent),
  expand: document.querySelectorAll('[data-cat]').length,
  search: !!document.querySelector('input.uis-search')
}))()`)
await shot('30-app-p4-anim-library.png')
await dump('kf', `(() => {
  const s = Array.from(document.querySelectorAll('style')).map(x=>x.textContent).join('')
  return { fadeIn: s.indexOf('@keyframes uis-fadeIn')>=0, orbit: s.indexOf('@keyframes uis-orbit')>=0 }
})()`)

// 展开全部
await app.ev(`(() => { const d = document.querySelector('[data-cat="in"]'); if (d) d.click(); return !!d })()`)
await sleep(600)
await dump('after-expand', `document.querySelectorAll('.uis-anim').length`)

// 选中按钮并应用淡入
await app.ev(`(() => { const el = Array.from(document.querySelectorAll('.uis-canvas .uis-el')).find(e=>e.querySelector('.e-btn')); if (!el) return false; const r = el.getBoundingClientRect(); el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:r.left+r.width/2,clientY:r.top+r.height/2})); el.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})); return true })()`)
await sleep(700)
await dump('selected', `(() => { const r = document.querySelector('.uis-right h4'); return r ? r.textContent : null })()`)
await app.ev(`(() => { const c = Array.from(document.querySelectorAll('.uis-anim')).find(e=>e.textContent.indexOf('淡入')>=0); if (c) c.click(); return !!c })()`)
await sleep(900)
await dump('applied', `(() => {
  const el = Array.from(document.querySelectorAll('.uis-canvas .uis-el')).find(e=>e.querySelector('.e-btn'))
  if (!el) return { err: 'no-el' }
  const cs = getComputedStyle(el)
  const d = JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1') || '{}')
  const b = (d.els||[]).find(e=>e.kind==='button')
  return { name: cs.animationName, dur: cs.animationDuration, styleAnim: b && b.style && b.style.anim, recent: d.recentAnims }
})()`)

// 收藏
await app.ev(`(() => { const s = document.querySelector('.uis-anim em.star'); if (s) s.click(); return !!s })()`)
await sleep(600)
await dump('fav', `(() => { const d = JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1') || '{}'); return d.favAnims })()`)

// 新建自定义（三个 prompt 由脚本自动回答）
await app.ev(`(() => { const t = Array.from(document.querySelectorAll('.uis-tab')).find(e=>e.textContent.trim()==='我的'); if (t) t.click(); return !!t })()`)
await sleep(500)
await app.ev(`(() => { const d = document.querySelector('[data-newanim]'); if (d) d.click(); return !!d })()`)
await sleep(1400)
await dump('custom', `(() => { const d = JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1') || '{}'); return { anims: d.anims, mine: document.querySelectorAll('.uis-mine').length } })()`)

// 应用自定义
await app.ev(`(() => { const c = Array.from(document.querySelectorAll('[data-cust]')).pop(); if (c) c.click(); return !!c })()`)
await sleep(800)
await dump('custom-applied', `(() => {
  const d = JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1') || '{}')
  const b = (d.els||[]).find(e=>e.kind==='button')
  return b && b.style ? { anim: b.style.anim, base: b.style.animBase, dur: b.style.animDur } : null
})()`)
await shot('31-app-p4-anim-applied.png')

// 刷新后仍生效
await app.send('Page.reload'); await sleep(7000)
await app.ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); if (leaf) (leaf.closest('button') || leaf).click(); return 1 })()`)
await sleep(2200)
await dump('after-reload', `(() => {
  const d = JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1') || '{}')
  const b = (d.els||[]).find(e=>e.kind==='button')
  const el = Array.from(document.querySelectorAll('.uis-canvas .uis-el')).find(e=>e.querySelector('.e-btn'))
  return { anim: b && b.style && b.style.anim, computed: el ? getComputedStyle(el).animationName : null, favs: d.favAnims, anims: (d.anims||[]).length }
})()`)
app.ws.close()
