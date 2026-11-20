import fs from 'node:fs'
const cookie = JSON.parse(fs.readFileSync('auth-cookie.json','utf8'))
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms))
const t=await (await fetch('http://127.0.0.1:9422/json/new?'+encodeURIComponent('about:blank'),{method:'PUT'})).json()
const ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r)
let id=0; const pend=new Map(); const errs=[]
ws.onmessage=(e)=>{const m=JSON.parse(e.data); if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);return} if(m.method==='Runtime.exceptionThrown')errs.push(m.params.exceptionDetails.text)}
const send=(method,params={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method,params}))})
const ev=async(x)=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});return r.result&&r.result.result?r.result.result.value:null}
await send('Runtime.enable');await send('Page.enable');await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride',{width:1500,height:950,deviceScaleFactor:1,mobile:false})
await send('Network.setCookie',{name:cookie.name,value:cookie.value,domain:'127.0.0.1',path:'/'})
await send('Page.navigate',{url:cookie.url}); await sleep(2600)
await ev("Array.from(document.querySelectorAll('button')).forEach(function(n){ if(n.textContent.trim()==='UI 工作台') n.click() });1"); await sleep(900)
await ev("(function(){var e=document.querySelector('.uis-canvas > .uis-el'); if(e) e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); return !!e})()"); await sleep(600)
const box=await ev("(function(){var i=document.querySelector('.uis-num'); if(!i) return null; var r=i.getBoundingClientRect(); return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2),v:i.value}})()")
if(box){
  await send('Input.dispatchMouseEvent',{type:'mousePressed',x:box.x,y:box.y,button:'left',clickCount:1})
  for(let k=1;k<=5;k++){ await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:box.x,y:box.y-8*k,button:'left',buttons:1}) ; await sleep(60) }
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:box.x,y:box.y-40,button:'left'})
  await sleep(300)
  console.log('scrub before',box.v,'after',await ev("document.querySelector('.uis-num').value"))
}
console.log('errs',errs.length)
ws.close();process.exit(0)
