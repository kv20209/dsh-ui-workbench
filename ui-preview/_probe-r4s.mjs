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
await ev("Array.from(document.querySelectorAll('button')).forEach(function(n){if(n.textContent.trim()==='UI 工作台')n.click()});1");await sleep(900)
await ev("(function(){var e=document.querySelector('.uis-canvas > .uis-el');if(e)e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:1,clientY:1}));return !!e})()");await sleep(700)
await ev("(function(){var a=Array.from(document.querySelectorAll('div')).filter(function(n){return n.textContent.trim()==='淡入'})[0];if(a)a.click();return !!a})()");await sleep(900)
await ev("(function(){var d=document.querySelector('.uis-right');if(d)d.scrollTop=9999;return 1})()");await sleep(400)
const tg=await ev("Array.from(document.querySelectorAll('.uis-tgl')).map(function(n){return n.textContent.trim()+(n.className.indexOf('on')>=0?'*':'')})")
console.log('toggles',JSON.stringify(tg))
await ev("(function(){var b=Array.from(document.querySelectorAll('.uis-tgl')).filter(function(n){return n.textContent.trim()==='滚动到才播'})[0];if(b)b.click();return !!b})()");await sleep(700)
console.log('style',await ev("(function(){var e=document.querySelector('.uis-canvas > .uis-el');var s=getComputedStyle(e);return {tl:s.animationTimeline,name:s.animationName,iter:s.animationIterationCount}})()"))
console.log('errs',errs.length)
ws.close();process.exit(0)
