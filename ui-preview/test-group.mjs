import fs from 'node:fs'
import http from 'node:http'

const BASE = 'http://127.0.0.1:60661'
const EXPORT_DIR = 'C:\\Users\\Administrator\\Desktop\\dsh-ui-studio-导出'
const OUT = 'ui-preview/shots'
const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))
const ck = Array.isArray(cookie) ? cookie : cookie.cookies || [cookie]
const getJSON = (u) => new Promise((res, rej) => {
  http.get(u, (r) => { let b = ''; r.on('data', (c) => (b += c)); r.on('end', () => { try { res(JSON.parse(b)) } catch { rej(new Error('bad ' + b.slice(0, 40))) } }) }).on('error', rej)
})
const list = await getJSON('http://127.0.0.1:9422/json/list')
const page = list.find((t) => t.type === 'page' && String(t.url).includes('60661'))
if (!page) throw new Error('no page')
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((r) => (ws.readyState === 1 ? r() : ws.addEventListener('open', r)))
let id = 0
const pend = new Map()
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) } })
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })) })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const ev = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })
  if (r.result && r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 200))
  return r.result && r.result.result ? r.result.result.value : undefined
}
const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true })
  fs.writeFileSync(`${OUT}/${name}`, Buffer.from(r.result.data, 'base64'))
  console.log('saved', name)
}
const clickCenter = async (sel) => {
  const b = await ev(`(function(){var e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;var r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`)
  if (!b) throw new Error('no el ' + sel)
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: b.x, y: b.y, button: 'left', clickCount: 1 })
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: b.x, y: b.y, button: 'left', clickCount: 1 })
  return b
}
const clickExact = async (text) => {
  const b = await ev(`(function(){var all=[].slice.call(document.querySelectorAll('button,div,span,a'));var t=all.filter(function(e){return e.children.length===0 && e.textContent.trim()===${JSON.stringify(text)}});var e=t[t.length-1];if(!e)return null;var r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`)
  if (b) {
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: b.x, y: b.y, button: 'left', clickCount: 1 })
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: b.x, y: b.y, button: 'left', clickCount: 1 })
  }
  return b ? 'ok' : 'no'
}

await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
const allck = await send('Network.getAllCookies')
for (const c of (allck.result.cookies || [])) await send('Network.deleteCookies', { name: c.name, domain: c.domain, path: c.path })
for (const c of ck) await send('Network.setCookie', { name: c.name, value: c.value, domain: '127.0.0.1', path: '/' })
await send('Page.navigate', { url: BASE + '/' })
await sleep(3000)
await ev("localStorage.removeItem('dsh-ui-studio:doc:v1')")
await send('Page.reload')
await sleep(3000)
await ev("document.querySelectorAll('button').forEach(function(b){if(b.textContent.trim()==='UI 工作台')b.click()})")
await sleep(2500)
await clickCenter('.uis-pagetab.add')
await sleep(1200)
await ev("(function(){var t=[].slice.call(document.querySelectorAll('.uis-pagetab')).filter(function(e){return e.textContent.indexOf('插件版')===0})[0];if(t)t.click()})()")
await sleep(1000)
console.log('has pages:', await ev("!!document.querySelector('.uis-pages')"))

// 用真实交互造「整体」：Shift 多选两个元素 → 绑定成一个整体
const ids = await ev("(function(){return [].slice.call(document.querySelectorAll('.uis-el')).map(function(e){return e.getAttribute('data-el')})})()")
console.log('ids before:', ids.length)
const rects = await ev(`(function(){
  var ids = ${JSON.stringify(ids.slice(0,2))};
  return ids.map(function(id){
    var e = document.querySelector('[data-el="' + id + '"]');
    if(!e) return null;
    var r = e.getBoundingClientRect();
    return { x: r.left + r.width/2, y: r.top + r.height/2 };
  });
})()`)
console.log('rects:', rects)
const r0 = rects[0], r1 = rects[1]
await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: r0.x, y: r0.y, button: 'left', clickCount: 1 })
await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r0.x, y: r0.y, button: 'left', clickCount: 1 })
await sleep(300)
await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: r1.x, y: r1.y, button: 'left', clickCount: 1, modifiers: 8 })
await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r1.x, y: r1.y, button: 'left', clickCount: 1, modifiers: 8 })
await sleep(500)
await clickExact('绑定成一个整体')
await sleep(800)
const ids2 = await ev("(function(){return [].slice.call(document.querySelectorAll('.uis-el')).map(function(e){return e.getAttribute('data-el')})})()")
const gid = ids2.filter(function(x){ return ids.indexOf(x) < 0 })[0]
console.log('group id:', gid, 'ids now:', ids2.length)
await clickCenter('[data-el="' + gid + '"]')
await sleep(600)
await shot('63-v11-group-canvas.png')

// 导出
await clickExact('导出包')
await sleep(1200)
await clickExact('开始导出')
await sleep(2500)
const msg = await ev("(function(){var t=document.querySelector('.uis-toast');return t?t.textContent:''})()")
console.log('toast:', msg)
const html = fs.readFileSync(EXPORT_DIR + '\\index.html', 'utf8')
console.log('size:', html.length)
console.log('hasKidA:', html.includes('导出报表'), 'hasGrpMark:', /data-el="g-test1"|id="g-test1"/.test(html), 'groupIdInHtml:', html.includes('g-test1'))
const jsonFile = fs.readdirSync(EXPORT_DIR).filter((f) => /json$/i.test(f))[0]
if (jsonFile) {
  const j = JSON.parse(fs.readFileSync(EXPORT_DIR + '\\' + jsonFile, 'utf8'))
  const els = ((j.pages || [])[0] || {}).els || []
  const grp = els.filter((e) => e.kind === 'group')[0]
  console.log('json group:', grp ? { id: grp.id, name: grp.name, kids: (grp.props && grp.props.kids || []).length } : null)
}
await send('Page.navigate', { url: 'file:///' + EXPORT_DIR.replace(/\\/g, '/') + '/index.html' })
await sleep(2000)
await shot('64-v11-export-group.png')
ws.close()
process.exit(0)
