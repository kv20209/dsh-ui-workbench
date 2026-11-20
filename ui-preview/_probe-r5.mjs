import fs from 'node:fs'
const cookie=JSON.parse(fs.readFileSync('auth-cookie.json','utf8')); const sleep=(ms)=>new Promise(r=>setTimeout(r,ms))
const t=await (await fetch('http://127.0.0.1:9422/json/new?'+encodeURIComponent('about:blank'),{method:'PUT'})).json()
const ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r)
let id=0;const pend=new Map()
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}}
const send=(m,p={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method:m,params:p}))})
const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});return r.result&&r.result.result?r.result.result.value:null}
await send('Runtime.enable');await send('Page.enable');await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride',{width:1500,height:950,deviceScaleFactor:1,mobile:false})
await send('Network.setCookie',{name:cookie.name,value:cookie.value,domain:'127.0.0.1',path:'/'})
await send('Page.navigate',{url:cookie.url});await sleep(2600)
await ev("Array.from(document.querySelectorAll('button')).forEach(function(n){if(n.textContent.trim()==='UI 工作台')n.click()});1");await sleep(900)
await ev("(function(){var t=Array.from(document.querySelectorAll('.uis-tab')).filter(function(n){return n.textContent.trim()==='图层'})[0];if(t)t.click();return !!t})()");await sleep(600)
await ev("(function(){var b=Array.from(document.querySelectorAll('.uis-laybar button')).filter(function(n){return n.textContent.trim()==='解绑'})[0];if(b)b.setAttribute('disabled','');return !!b})()");await sleep(300)
const r=await ev("(function(){var b=Array.from(document.querySelectorAll('.uis-laybar button')).filter(function(n){return n.textContent.trim()==='新建组'})[0];if(!b)return null;var q=b.getBoundingClientRect();return {x:q.left+q.width/2,y:q.top+q.height/2}})()")
if(r){await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:r.x,y:r.y});await sleep(400)}
await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:r?r.x:700,y:r?r.y:400});await sleep(300)
const shot=await send('Page.captureScreenshot',{format:'png'})
fs.writeFileSync('shots/70-app-p30-btn-states.png',Buffer.from(shot.result.data,'base64'))
console.log('saved 70-app-p30-btn-states.png')
ws.close();process.exit(0)
