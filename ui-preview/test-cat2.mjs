import fs from 'node:fs'

const shots = 'ui-preview/shots'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const tabs = await (await fetch('http://127.0.0.1:9422/json/list')).json()
const target = tabs.find((t) => t.type === 'page')
if (!target) throw new Error('no page')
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
  await sleep(160)
}
const key = async (k, code, vk) => {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk })
  await sleep(180)
}

await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Page.navigate', { url: 'http://127.0.0.1:60661/' })
await sleep(2600)
await evalJs(`localStorage.removeItem('dsh-ui-studio:doc:v1'); 'ok'`)
await send('Page.reload', { ignoreCache: true })
await sleep(2600)

await evalJs(`(function(){
  var b=[...document.querySelectorAll('button')].find(function(x){return (x.textContent||'').trim()==='UI 工作台'});
  if(b) b.click(); return !!b
})()`)
await sleep(1300)

const addText = await evalJs(`(function(){
  var c=document.querySelector('.uis-comp[data-add="text"]');
  if(!c) return null;
  var r=c.getBoundingClientRect(); return {x:r.left+r.width/2, y:r.top+r.height/2}
})()`)
console.log('addText', addText)
await click(addText.x, addText.y)
await click(addText.x, addText.y)

const two = await evalJs(`(function(){
  var els=[...document.querySelectorAll('.uis-el')];
  return els.slice(-2).map(function(e){var r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})
})()`)
console.log('pick', two)
await click(two[0].x, two[0].y, false)
await click(two[1].x, two[1].y, true)

let st = await evalJs(`(function(){
  var d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}');
  var sel=[...document.querySelectorAll('.uis-el')].filter(function(e){return /sel/.test(e.className)}).length;
  return {els:(d.els||[]).length, selNodes: sel}
})()`)
console.log('after shift select', st)

await evalJs(`document.body.focus(); 'ok'`)
await key('g', 'KeyG', 71)
await sleep(600)

const readGroups = () => evalJs(`(function(){
  var d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}');
  var gs=(d.els||[]).filter(function(e){return e.kind==='group'});
  return {groups: gs.length, names: gs.map(function(e){return e.name})}
})()`)
let g = await readGroups()
if (!g.groups) {
  const bt = await evalJs(`(function(){
    var bs=[...document.querySelectorAll('button')].filter(function(b){return /绑定|成整体/.test(b.textContent||'')});
    if(!bs.length) return null;
    var r=bs[0].getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2, text:bs[0].textContent.trim()}
  })()`)
  console.log('fallback bind button', bt)
  if (bt) { await click(bt.x, bt.y); await sleep(700) }
  g = await readGroups()
}
console.log('grouped', g)

const saveBt = await evalJs(`(function(){
  var b=document.querySelector('[data-cat-act="save"]');
  if(!b) return null;
  var r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}
})()`)
console.log('save button', saveBt)
if (saveBt) {
  await click(saveBt.x, saveBt.y)
  await sleep(450)
  const filled = await evalJs(`(function(){
    var i=document.querySelector('.uis-ask-i');
    if(!i) return 'no input';
    var setter=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set;
    setter.call(i,'顶部工具条');
    i.dispatchEvent(new Event('input',{bubbles:true}));
    var b=document.querySelector('.uis-ask-b[data-ask="1"]')||[...document.querySelectorAll('.uis-ask-wrap button')].pop();
    if(b) b.click();
    return 'filled'
  })()`)
  console.log('askText', filled)
  await sleep(700)
}
const cats = await evalJs(`(function(){
  var d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}');
  return {n:(d.cats||[]).length, names:(d.cats||[]).map(function(c){return c.name})}
})()`)
console.log('cats saved', cats)

await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true }).then((r) => {
  fs.writeFileSync(shots + '/58-v11-my-cats.png', Buffer.from(r.data, 'base64'))
})
console.log('saved 58')
ws.close()
process.exit(0)
