import fs from 'node:fs'
const cookie=JSON.parse(fs.readFileSync('auth-cookie.json','utf8')); const sleep=(ms)=>new Promise(r=>setTimeout(r,ms))
const t=await (await fetch('http://127.0.0.1:9422/json/new?'+encodeURIComponent('about:blank'),{method:'PUT'})).json()
const ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r)
let id=0;const pend=new Map();const errs=[]
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);return}if(m.method==='Runtime.exceptionThrown')errs.push(m.params.exceptionDetails.text)}
const send=(m,p={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method:m,params:p}))})
const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});return r.result&&r.result.result?r.result.result.value:null}
await send('Runtime.enable');await send('Page.enable');await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride',{width:1500,height:950,deviceScaleFactor:1,mobile:false})
await send('Network.setCookie',{name:cookie.name,value:cookie.value,domain:'127.0.0.1',path:'/'})
await send('Page.navigate',{url:cookie.url});await sleep(2600)
await ev("localStorage.removeItem('dsh-ui-studio:doc:v1');1");await send('Page.reload');await sleep(2400)
await ev("Array.from(document.querySelectorAll('button')).forEach(function(n){if(n.textContent.trim()==='UI 工作台')n.click()});1");await sleep(1500)
await ev("(function(){var b=Array.from(document.querySelectorAll('.uis-btn')).filter(function(n){return (n.getAttribute('title')||'').indexOf('撤销')>=0})[0]; return b? 'has':'no-btn'})()")
const before = await ev("document.querySelectorAll('.uis-canvas > .uis-el').length")
await ev("(function(){var c=document.querySelector('[data-add=\"rect\"]'); if(c) c.click(); return 1})()"); await sleep(500)
const add = await ev("document.querySelectorAll('.uis-canvas > .uis-el').length")
await ev("(function(){var b=Array.from(document.querySelectorAll('.uis-btn')).filter(function(n){return (n.getAttribute('title')||'').indexOf('撤销')>=0})[0]; if(b) b.click(); return 1})()"); await sleep(600)
const undo = await ev("document.querySelectorAll('.uis-canvas > .uis-el').length")
console.log('add', before,'->',add,'undo->',undo)
// 多选
const ms = await ev(`(function(){
  var els=document.querySelectorAll('.uis-canvas > .uis-el');
  function tap(i, mod){ var e=els[i]; var r=e.getBoundingClientRect(); var o={bubbles:true,clientX:r.left+6,clientY:r.top+6,button:0,shiftKey:!!(mod&&mod.shift),ctrlKey:!!(mod&&mod.ctrl)}; e.dispatchEvent(new PointerEvent('pointerdown',o)); window.dispatchEvent(new PointerEvent('pointerup',o)) }
  tap(0); var a=document.querySelectorAll('.is-msel').length
  tap(1,{shift:true}); var b=document.querySelectorAll('.is-msel').length
  tap(1,{ctrl:true}); var c=document.querySelectorAll('.is-msel').length
  return [a,b,c].join(',')
})()`)
console.log('msel', ms, 'errs', errs.length)
ws.close();process.exit(0)
