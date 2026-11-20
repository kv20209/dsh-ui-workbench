import fs from 'node:fs'
const cookie=JSON.parse(fs.readFileSync('auth-cookie.json','utf8')); const sleep=(ms)=>new Promise(r=>setTimeout(r,ms))
const t=await (await fetch('http://127.0.0.1:9422/json/new?'+encodeURIComponent('about:blank'),{method:'PUT'})).json()
const ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r)
let id=0;const pend=new Map();const errs=[]
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);return}if(m.method==='Runtime.exceptionThrown')errs.push(m.params.exceptionDetails.text)}
const send=(m,p={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method:m,params:p}))})
const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});return r.result&&r.result.result?r.result.result.value:null}
await send('Runtime.enable');await send('Page.enable');await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride',{width:1400,height:900,deviceScaleFactor:1,mobile:false})
await send('Network.setCookie',{name:cookie.name,value:cookie.value,domain:'127.0.0.1',path:'/'})
await send('Page.navigate',{url:cookie.url});await sleep(2600)
await ev("Array.from(document.querySelectorAll('button')).forEach(function(n){if(n.textContent.trim()==='UI 工作台')n.click()});1");await sleep(900)
await ev(`window.__tap = function(i, mod){ var els=document.querySelectorAll('.uis-canvas > .uis-el'); var e=els[i]; if(!e) return 'no-el'; var r=e.getBoundingClientRect(); var o={bubbles:true,clientX:r.left+r.width/2,clientY:r.top+r.height/2,shiftKey:!!(mod&&mod.shift),ctrlKey:!!(mod&&mod.ctrl)}; e.dispatchEvent(new PointerEvent('pointerdown',o)); window.dispatchEvent(new PointerEvent('pointerup',o)); return 'ok' };1`)
const cnt=()=>ev("document.querySelectorAll('.uis-canvas > .uis-el.is-msel').length")
await ev("__tap(0,{shift:true})"); await sleep(300); console.log('after1', await cnt(), 'selbox', await ev("!!document.querySelector('.uis-selbox')"))
await ev("__tap(1,{shift:true})"); await sleep(300); console.log('afterShift', await cnt())
await ev("__tap(1,{ctrl:true})"); await sleep(300); console.log('afterCtrl', await cnt())
await ev("(function(){var w=document.querySelector('.uis-canvaswrap'); var r=w.getBoundingClientRect(); var o={bubbles:true,clientX:r.left+6,clientY:r.top+6}; w.dispatchEvent(new PointerEvent('pointerdown',o)); window.dispatchEvent(new PointerEvent('pointerup',o)); return 1})()")
await sleep(400)
console.log('afterBlank', await cnt(), 'selbox', await ev("!!document.querySelector('.uis-selbox')"))
console.log('errs',errs.length)
ws.close();process.exit(0)
