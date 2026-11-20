import fs from 'node:fs'
import http from 'node:http'

const BASE = 'http://127.0.0.1:60661'
const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))
const ck = Array.isArray(cookie) ? cookie : cookie.cookies || [cookie]

const getJSON = (url) => new Promise((res, rej) => {
  http.get(url, (r) => {
    let b = ''
    r.on('data', (c) => (b += c))
    r.on('end', () => {
      try { res(JSON.parse(b)) } catch (e) { rej(new Error('bad json: ' + b.slice(0, 80))) }
    })
  }).on('error', rej)
})

const list = await getJSON('http://127.0.0.1:9422/json/list')
const page = list.find((t) => t.type === 'page' && String(t.url).includes('60661'))
if (!page) throw new Error('no page target')

const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((r) => { if (ws.readyState === 1) r(); else ws.addEventListener('open', r) })

let id = 0
const pend = new Map()
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data)
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) }
})
const send = (method, params = {}) => new Promise((res) => {
  const i = ++id
  pend.set(i, res)
  ws.send(JSON.stringify({ id: i, method, params }))
})
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const ev = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })
  if (r.result && r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300))
  return r.result && r.result.result ? r.result.result.value : undefined
}

await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Network.enable')
for (const c of ck) await send('Network.setCookie', { name: c.name, value: c.value, domain: '127.0.0.1', path: '/' })

await send('Page.navigate', { url: BASE + '/?t=' + Date.now() })
await sleep(2600)
await ev(`(function(){localStorage.removeItem('dsh-ui-studio:doc:v1');return 1})()`)
await send('Page.reload')
await sleep(2600)
await ev(`(function(){var b=[...document.querySelectorAll('button')].find(function(x){return x.textContent.indexOf('UI 工作台')>=0});if(b)b.click();return 1})()`)
await sleep(1800)

// 先造 10 个新页面
for (let k = 0; k < 10; k++) {
  await ev(`(function(){var a=document.querySelectorAll('.uis-pagetab.add');if(a[0])a[0].click();return a.length})()`)
  await sleep(160)
}
await sleep(600)

const m = await ev(`(function(){
  var el=document.querySelector('.uis-pages'); if(!el) return {none:1};
  var r=el.getBoundingClientRect();
  return { tabs:document.querySelectorAll('.uis-pagetab').length, client:el.clientWidth, scroll:el.scrollWidth,
           sw:r.width, overflow: el.scrollWidth>el.clientWidth+1,
           overflowX:getComputedStyle(el).overflowX, sh:el.offsetHeight-r.height*0, innerH:el.clientHeight,
           topH: document.querySelector('.uis-top').getBoundingClientRect().height,
           topRight: (document.querySelector('.uis-top>.uis-btn')||{getBoundingClientRect:()=>({right:0})}).getBoundingClientRect().right }
})()`)
console.log('measure', m)

await ev(`(function(){var el=document.querySelector('.uis-pages');el.scrollLeft=el.scrollWidth;return el.scrollLeft})()`)
await sleep(400)
const sc = await ev(`(function(){var el=document.querySelector('.uis-pages');return {left:el.scrollLeft,max:el.scrollWidth-el.clientWidth}})()`)
console.log('scrolled', sc)

const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true })
fs.writeFileSync('ui-preview/shots/59-v11-pagetabs-scroll.png', Buffer.from(shot.result.data, 'base64'))
console.log('saved 59-v11-pagetabs-scroll.png')

ws.close()
process.exit(0)
