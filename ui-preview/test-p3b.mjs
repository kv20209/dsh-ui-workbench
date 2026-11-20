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
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p[1](new Error(JSON.stringify(m.error))) : p[0](m.result) } })
  await new Promise((res) => ws.addEventListener('open', res))
  const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pend.set(mid, [res, rej]); ws.send(JSON.stringify({ id: mid, method, params })) })
  const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 500)); return r.result.value }
  return { ws, send, ev }
}

const app = await target()
await app.send('Page.enable'); await app.send('Runtime.enable'); await app.send('Network.enable')
await app.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await app.send('Network.setCookie', { name: auth.name, value: auth.value, url: BASE, domain: '127.0.0.1', path: '/', httpOnly: true, sameSite: 'Strict' })
await app.send('Page.navigate', { url: BASE }); await sleep(9000)
await app.ev(`(() => { const b = Array.from(document.querySelectorAll('button,[role="button"]')).find((el) => /^(继续|知道了)$/.test((el.textContent||'').trim())); if (b) b.click(); return 1 })()`)
await sleep(500)
await app.ev(`(() => { const leaf = Array.from(document.querySelectorAll('*')).find((el) => el.children.length === 0 && (el.textContent||'').trim() === 'UI 工作台'); if (leaf) (leaf.closest('button')||leaf).click(); return 1 })()`)
await sleep(2200)
const shot = async (n) => { const s = await app.send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(HERE, 'shots', n), Buffer.from(s.data, 'base64')); console.log('saved', n) }
const dump = (label, expr) => app.ev(expr).then((v) => console.log(label, JSON.stringify(v)))

await dump('tabs-before', `Array.from(document.querySelectorAll('.uis-pagetab')).map(e=>e.textContent)`)
await app.ev(`(() => { const b = Array.from(document.querySelectorAll('.uis-pagetab')).find(e=>e.textContent.trim()==='+'); if(b) b.click(); return !!b })()`)
await sleep(900)
await dump('tabs-after-add', `Array.from(document.querySelectorAll('.uis-pagetab')).map(e=>e.textContent)`)
await dump('canvas', `(() => { const c = document.querySelector('.uis-canvas'); return { w: c.style.width, h: c.style.height, els: c.querySelectorAll('.uis-el').length } })()`)

// 手机尺寸
await app.ev(`(() => { const p = Array.from(document.querySelectorAll('.uis-pill')).find(e=>e.textContent.indexOf('手机')===0); if(p) p.click(); return !!p })()`)
await sleep(700)
await dump('after-phone', `(() => { const c = document.querySelector('.uis-canvas'); return { w: c.style.width, h: c.style.height } })()`)
// 手机页放两个元素，便于验证切页后不是空白
await app.ev(`(() => { const a = document.querySelector('[data-add="text"]'); if(a) a.click(); return !!a })()`)
await sleep(600)
await app.ev(`(() => { const a = document.querySelector('[data-add="button"]'); if(a) a.click(); return !!a })()`)
await sleep(600)
await dump('page2-els', `document.querySelectorAll('.uis-canvas .uis-el').length`)
// 回第一块画布
await app.ev(`(() => { const t = Array.from(document.querySelectorAll('.uis-pagetab')).find(e=>e.textContent.trim()==='插件版'); if(t) t.click(); return !!t })()`)
await sleep(800)
await dump('back-first', `(() => { const c = document.querySelector('.uis-canvas'); return { w: c.style.width, h: c.style.height, els: c.querySelectorAll('.uis-el').length } })()`)

// 选按钮 + 设跳转
await app.ev(`(() => { const b = Array.from(document.querySelectorAll('.uis-canvas .uis-el')).find(e=>e.querySelector('.e-btn')); if(b){ b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:0,clientY:0})); b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})); } return !!b })()`)
await sleep(700)
await dump('selected', `(() => { const t = document.querySelector('.uis-rhead'); return t ? t.textContent.slice(0,40) : null })()`)
const setLink = await app.ev(`(() => {
  const sects = Array.from(document.querySelectorAll('.uis-sect'));
  const s = sects.find((x)=>x.querySelector('h4') && x.querySelector('h4').textContent.indexOf('点击跳转')===0);
  if(!s) return 'no-sect';
  const seg = Array.from(s.querySelectorAll('.uis-mini4 > *')).find(e=>e.textContent.trim()==='切画布');
  if(!seg) return 'no-seg';
  seg.click();
  return 'ok';
})()`)
console.log('setLink', setLink)
await sleep(800)
const picked = await app.ev(`(() => {
  const sects = Array.from(document.querySelectorAll('.uis-sect'));
  const s = sects.find((x)=>x.querySelector('h4') && x.querySelector('h4').textContent.indexOf('点击跳转')===0);
  if(!s) return 'no-sect';
  const sel = s.querySelector('select.uis-sel');
  if(!sel) return 'no-select';
  const opt = Array.from(sel.options).find(o=>o.textContent.indexOf('画布 2')===0);
  if(!opt) return 'no-option:' + Array.from(sel.options).map(o=>o.textContent).join('|');
  const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype,'value').set;
  setter.call(sel, opt.value);
  sel.dispatchEvent(new Event('change',{bubbles:true}));
  return 'picked:' + opt.textContent;
})()`)
console.log('picked', picked)
await sleep(700)
await shot('24-app-p3b-pages.png')
await dump('doc-link', `(() => { const d = JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}'); const b = (d.els||[]).find(e=>e.kind==='button'); return { link: b && b.style && b.style.link, pages: (d.pages||[]).length } })()`)

// 导出
await app.ev(`(() => { const b = Array.from(document.querySelectorAll('.uis-top .uis-btn')).find((x)=>x.textContent.trim()==='导出包'); if (b) b.click(); return !!b })()`)
await sleep(1500)
await app.ev(`(() => { const m = document.querySelector('.uis-mcard'); const b = m && Array.from(m.querySelectorAll('.uis-btn')).find((x)=>x.textContent.trim()==='开始导出'); if(b) b.click(); return !!b })()`)
let msg = ''
for (let i = 0; i < 25; i++) {
  await sleep(1200)
  msg = await app.ev(`(() => { const m = document.querySelector('.uis-mcard'); const el = m && m.querySelector('.msg'); return el ? el.textContent : '' })()`)
  if (msg && /成功|失败/.test(msg)) break
}
console.log('export msg', msg)
await shot('25-app-p3b-export-done.png')

// 打开导出的文件，点按钮验证切页
const file = 'file:///C:/Users/Administrator/Desktop/dsh-ui-studio-%E5%AF%BC%E5%87%BA/index.html'
const page2 = await target()
await page2.send('Page.enable')
await page2.send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 900, deviceScaleFactor: 1, mobile: false })
await page2.send('Page.navigate', { url: file }); await sleep(2500)
console.log('pages in export', await page2.ev(`Array.from(document.querySelectorAll('.uis-page')).map(s=>({id:s.getAttribute('data-page'), display:getComputedStyle(s).display}))`))
console.log('link nodes', await page2.ev(`document.querySelectorAll('[data-link-mode]').length`))
const before = await page2.ev(`Array.from(document.querySelectorAll('.uis-page')).map(s=>getComputedStyle(s).display).join(',')`)
await page2.ev(`(() => { const n = document.querySelector('[data-link-mode="page"]'); if(!n) return false; n.click(); return true })()`)
await sleep(600)
const after = await page2.ev(`Array.from(document.querySelectorAll('.uis-page')).map(s=>getComputedStyle(s).display).join(',')`)
console.log('display before', before, '-> after', after)
const s2 = await page2.send('Page.captureScreenshot', { format: 'png' })
fs.writeFileSync(path.join(HERE, 'shots', '26-p3b-export-page2.png'), Buffer.from(s2.data, 'base64'))
console.log('saved 26-p3b-export-page2.png')
page2.ws.close()
app.ws.close()
