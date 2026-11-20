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
await ev("localStorage.setItem('dsh-ui-studio:panelw:v1','{\"l\":240,\"r\":300}');location.reload()");await sleep(2600)
await ev("Array.from(document.querySelectorAll('button')).forEach(function(n){if(n.textContent.trim()==='UI 工作台')n.click()});1");await sleep(1400)
const W=async()=>await ev("Math.round(document.querySelector('.uis-left').getBoundingClientRect().width)")
const edge=JSON.parse(await ev("(function(){var l=document.querySelector('.uis-left');var r=l.getBoundingClientRect();return JSON.stringify({x:Math.round(r.right-5),y:Math.round(r.top+260)})})()"))
// 纯点击（不移动）→ 宽度不变
await send('Input.dispatchMouseEvent',{type:'mousePressed',x:edge.x,y:edge.y,button:'left',buttons:1})
await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:edge.x,y:edge.y,button:'left',buttons:0});await sleep(250)
console.log('afterClick',await W())
// 拖动 2px（小于阈值）→ 不变
await send('Input.dispatchMouseEvent',{type:'mousePressed',x:edge.x,y:edge.y,button:'left',buttons:1})
await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:edge.x+2,y:edge.y,button:'left',buttons:1});await sleep(80)
await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:edge.x+2,y:edge.y,button:'left',buttons:0});await sleep(250)
console.log('after2px',await W())
// 拖动 60px → 生效
await send('Input.dispatchMouseEvent',{type:'mousePressed',x:edge.x,y:edge.y,button:'left',buttons:1})
for(let i=1;i<=3;i++){await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:edge.x+i*20,y:edge.y,button:'left',buttons:1});await sleep(60)}
await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:edge.x+60,y:edge.y,button:'left',buttons:0});await sleep(300)
console.log('afterDrag60',await W(),'errs',errs.length)
ws.close();process.exit(0)
