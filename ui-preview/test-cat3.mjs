import fs from 'node:fs'

const shots = 'ui-preview/shots'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const tabs = await (await fetch('http://127.0.0.1:9422/json/list')).json()
const target = tabs.find((t) => t.type === 'page')
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej) })

let id = 0
const pending = new Map()
ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data)
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id) }
})
const send = (method, params) => new Promise((res, rej) => {
  const i = ++id
  pending.set(i, (m) => (m.error ? rej(new Error(method + ': ' + JSON.stringify(m.error))) : res(m.result)))
  ws.send(JSON.stringify({ id: i, method, params: params || {} }))
})
const evalJs = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })
  if (r.exceptionDetails) throw new Error('eval: ' + JSON.stringify(r.exceptionDetails).slice(0, 300))
  return r.result.value
}
const mouse = (type, x, y, extra) => send('Input.dispatchMouseEvent', Object.assign({ type, x, y, button: 'left', clickCount: 1 }, extra || {}))
const click = async (x, y, shift) => {
  const mods = shift ? 8 : 0
  await mouse('mouseMoved', x, y, { modifiers: mods })
  await mouse('mousePressed', x, y, { modifiers: mods })
  await mouse('mouseReleased', x, y, { modifiers: mods })
  await sleep(200)
}
const key = async (k, code, vk) => {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk })
  await sleep(200)
}
const docState = () => evalJs(`(function(){
  var d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}');
  var gs=(d.els||[]).filter(function(e){return e.kind==='group'});
  return {els:(d.els||[]).length, groups:gs.length, cats:(d.cats||[]).length, names:(d.cats||[]).map(function(c){return c.name})}
})()`)

await send('Page.enable'); await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Page.navigate', { url: 'http://127.0.0.1:60661/' })
await sleep(2600)
await evalJs(`localStorage.removeItem('dsh-ui-studio:doc:v1'); 'ok'`)
await send('Page.reload', { ignoreCache: true })
await sleep(2600)
await evalJs(`(function(){var b=[...document.querySelectorAll('button')].find(function(x){return (x.textContent||'').trim()==='UI 工作台'}); if(b)b.click(); return !!b})()`)
await sleep(1400)

// 切到「图层」页签，用行选中两个元素（不重叠、可多选）
const layTab = await evalJs(`(function(){
  var b=[...document.querySelectorAll('.uis-tabs button, .uis-tab')].find(function(x){return (x.textContent||'').trim()==='图层'});
  if(!b) return null; var r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}
})()`)
console.log('layer tab', layTab)
if (layTab) { await click(layTab.x, layTab.y); await sleep(500) }

const rows = await evalJs(`(function(){
  var rs=[...document.querySelectorAll('[data-lay-id]')].filter(function(e){return e.getBoundingClientRect().height>0});
  return rs.slice(0,3).map(function(e){var r=e.getBoundingClientRect();return {id:e.getAttribute('data-lay-id'), x:r.left+60, y:r.top+r.height/2, t:(e.textContent||'').trim().slice(0,12)}})
})()`)
console.log('rows', rows)
if (rows.length >= 2) {
  await click(rows[0].x, rows[0].y, false)
  await click(rows[1].x, rows[1].y, true)
}
console.log('after row select', await evalJs(`(function(){
  return {selRows: document.querySelectorAll('[data-lay-id].on, [data-lay-id].sel, [data-lay-id].active').length,
          bindBtns: [...document.querySelectorAll('button')].filter(function(b){return /绑定|成整体/.test(b.textContent||'')}).map(function(b){return b.textContent.trim()})}
})()`))

await evalJs(`document.body.focus(); 'ok'`)
await key('g', 'KeyG', 71)
await sleep(900)
console.log('after G', await docState())

let d = await docState()
if (!d.groups) {
  const bt = await evalJs(`(function(){
    var bs=[...document.querySelectorAll('button')].filter(function(b){return /绑定|成整体/.test(b.textContent||'')});
    if(!bs.length) return null; var r=bs[0].getBoundingClientRect();
    return {x:r.left+r.width/2,y:r.top+r.height/2,text:bs[0].textContent.trim()}
  })()`)
  console.log('fallback button', bt)
  if (bt) { await click(bt.x, bt.y); await sleep(900); d = await docState(); console.log('after button', d) }
}

// 存为类目
const saveBt = await evalJs(`(function(){
  var b=document.querySelector('[data-cat-act="save"]'); if(!b) return null;
  var r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}
})()`)
console.log('save bt', saveBt)
if (saveBt) {
  await click(saveBt.x, saveBt.y); await sleep(500)
  console.log('askText', await evalJs(`(function(){
    var i=document.querySelector('.uis-ask-i'); if(!i) return 'no input';
    var setter=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set;
    setter.call(i,'顶部工具条'); i.dispatchEvent(new Event('input',{bubbles:true}));
    var b=document.querySelector('.uis-ask-b[data-ask="1"]')||[...document.querySelectorAll('.uis-ask-wrap button')].pop();
    if(b) b.click(); return 'ok'
  })()`))
  await sleep(900)
}
console.log('final', await docState())

await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true }).then((r) => {
  fs.writeFileSync(shots + '/58-v11-my-cats.png', Buffer.from(r.data, 'base64'))
})
console.log('saved 58')
ws.close(); process.exit(0)
