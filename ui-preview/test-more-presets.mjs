import fs from 'node:fs'

const BASE = 'http://127.0.0.1:60661'
const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const list = await fetch('http://127.0.0.1:9422/json/list').then((r) => r.json())
const page = list.find((t) => t.type === 'page') || list[0]
const ws = new WebSocket(page.webSocketDebuggerUrl)
let id = 0
const pending = new Map()
ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data)
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id) }
})
await new Promise((r) => ws.addEventListener('open', r))
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })) })
const evalJs = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })
  return r.result && r.result.result ? r.result.result.value : undefined
}

await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Network.setCookie', { name: cookie.name, value: cookie.value, url: cookie.url || BASE + '/', path: '/', httpOnly: true })
await send('Page.navigate', { url: BASE + '/?t=' + Date.now() })
await sleep(4500)

// 打开工作台
await evalJs(`(function(){var b=[].slice.call(document.querySelectorAll('button,a')).find(function(x){return (x.textContent||'').trim()==='UI 工作台'});if(b){b.click();return 'ok'}return 'no'})()`)
await sleep(2500)
// 预设页签
await evalJs(`(function(){var t=[].slice.call(document.querySelectorAll('.uis-tab')).find(function(x){return (x.textContent||'').trim()==='预设'});if(t){t.click();return 'ok'}return 'no'})()`)
await sleep(1200)

const stat = await evalJs(`(function(){
  var cards=[].slice.call(document.querySelectorAll('.uis-pcard'));
  return {total:cards.length, names:cards.map(function(c){return (c.querySelector('b')||{}).textContent}), groups:[].slice.call(document.querySelectorAll('.uis-sub')).map(function(s){return (s.textContent||'').slice(0,18)})}
})()`)
console.log('cards', JSON.stringify(stat))
await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true }).then((r) => fs.writeFileSync('ui-preview/shots/48-v11-presets-more.png', Buffer.from(r.result.data, 'base64')))
console.log('saved 48')

const clickCard = async (name) => {
  const r = await evalJs(`(function(){var c=[].slice.call(document.querySelectorAll('.uis-pcard')).find(function(x){return (x.querySelector('b')||{}).textContent==='${name}'});if(!c)return 'no';c.click();return 'ok'})()`)
  return r
}
console.log('click ecom:', await clickCard('商品列表页'))
await sleep(1600)
const s1 = await evalJs(`(function(){return {els:document.querySelectorAll('.uis-el').length, tabs:[].slice.call(document.querySelectorAll('.uis-pagetab')).map(function(t){return (t.textContent||'').replace('×','').trim()})}})()`)
console.log('after ecom:', JSON.stringify(s1))
await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true }).then((r) => fs.writeFileSync('ui-preview/shots/49-v11-preset-ecom.png', Buffer.from(r.result.data, 'base64')))
console.log('saved 49')

console.log('click pricing:', await clickCard('价格页'))
await sleep(1500)
const s2 = await evalJs(`({els:document.querySelectorAll('.uis-el').length, page:(document.querySelector('.uis-pagetab.on')||{}).textContent})`)
console.log('after pricing:', JSON.stringify(s2))
await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true }).then((r) => fs.writeFileSync('ui-preview/shots/50-v11-preset-pricing.png', Buffer.from(r.result.data, 'base64')))
console.log('saved 50')

// 弹窗预设
await evalJs(`(function(){var b=[].slice.call(document.querySelectorAll('.uis-pagetab.add')).find(function(x){return (x.textContent||'').indexOf('新建弹窗')>=0});if(b){b.click();return 'ok'}return 'no'})()`)
await sleep(1200)
console.log('click m-pay:', await clickCard('支付弹窗'))
await sleep(1400)
const s3 = await evalJs(`({els:document.querySelectorAll('.uis-el').length, banner:(document.querySelector('.uis-modalbanner')||{}).textContent})`)
console.log('modal after m-pay:', JSON.stringify(s3))
await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true }).then((r) => fs.writeFileSync('ui-preview/shots/51-v11-preset-modal-pay.png', Buffer.from(r.result.data, 'base64')))
console.log('saved 51')

ws.close()
