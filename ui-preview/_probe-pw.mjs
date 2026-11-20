import fs from 'node:fs'
const cookie=JSON.parse(fs.readFileSync('auth-cookie.json','utf8'));const sleep=(ms)=>new Promise(r=>setTimeout(r,ms))
const t=await (await fetch('http://127.0.0.1:9422/json/new?'+encodeURIComponent('about:blank'),{method:'PUT'})).json()
const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r)
let id=0;const p=new Map();const errs=[]
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&p.has(m.id)){p.get(m.id)(m);p.delete(m.id);return}if(m.method==='Runtime.exceptionThrown')errs.push(m.params.exceptionDetails.text)}
const send=(m,q={})=>new Promise(r=>{const i=++id;p.set(i,r);ws.send(JSON.stringify({id:i,method:m,params:q}))})
const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});return r.result&&r.result.result?r.result.result.value:null}
await send('Runtime.enable');await send('Page.enable');await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride',{width:1500,height:950,deviceScaleFactor:1,mobile:false})
await send('Network.setCookie',{name:cookie.name,value:cookie.value,domain:'127.0.0.1',path:'/'})
await send('Page.navigate',{url:cookie.url});await sleep(2600)
await ev("Array.from(document.querySelectorAll('button')).forEach(function(n){if(n.textContent.trim()==='UI 工作台')n.click()});1");await sleep(1400)
const w=async()=>await ev("(function(){var l=document.querySelector('.uis-left'),r=document.querySelector('.uis-right');return JSON.stringify({l:Math.round(l.getBoundingClientRect().width),r:Math.round(r.getBoundingClientRect().width)})})()")
console.log('init',await w())
const lr=JSON.parse(await ev("(function(){var l=document.querySelector('.uis-left');var r=l.getBoundingClientRect();return JSON.stringify({x:Math.round(r.right-3),y:Math.round(r.top+200)})})()"))
await send('Input.dispatchMouseEvent',{type:'mousePressed',x:lr.x,y:lr.y,button:'left',buttons:1})
for(let i=1;i<=3;i++){await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:lr.x+i*20,y:lr.y,button:'left',buttons:1});await sleep(60)}
await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:lr.x+60,y:lr.y,button:'left',buttons:0});await sleep(300)
console.log('afterDrag',await w(),'saved',await ev("localStorage.getItem('dsh-ui-studio:panelw:v1')"))
console.log('errs',errs.length)
ws.close();process.exit(0)
