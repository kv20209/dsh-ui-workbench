import fs from 'node:fs'
const cookie=JSON.parse(fs.readFileSync('auth-cookie.json','utf8'));const sleep=(ms)=>new Promise(r=>setTimeout(r,ms))
const t=await (await fetch('http://127.0.0.1:9422/json/new?'+encodeURIComponent('about:blank'),{method:'PUT'})).json()
const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r)
let id=0;const pend=new Map();const errs=[]
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);return}if(m.method==='Runtime.exceptionThrown')errs.push(m.params.exceptionDetails.text)}
const send=(m,p={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method:m,params:p}))})
const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});return r.result&&r.result.result?r.result.result.value:null}
await send('Runtime.enable');await send('Page.enable');await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride',{width:1500,height:950,deviceScaleFactor:1,mobile:false})
await send('Network.setCookie',{name:cookie.name,value:cookie.value,domain:'127.0.0.1',path:'/'})
await send('Page.navigate',{url:cookie.url});await sleep(2600)
await ev("Array.from(document.querySelectorAll('button')).forEach(function(n){if(n.textContent.trim()==='UI 工作台')n.click()});1");await sleep(1500)
const c0=JSON.parse(await ev("(function(){var w=document.querySelector('.uis-canvaswrap');var r=w.getBoundingClientRect();return JSON.stringify({x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)})})()"))
for(let i=0;i<5;i++){await send('Input.dispatchMouseEvent',{type:'mouseWheel',x:c0.x,y:c0.y,deltaX:0,deltaY:-120,modifiers:1});await sleep(180)}
console.log('pct', await ev("(document.querySelector('.uis-zoombadge')||{}).textContent||''"))
console.log('scroll0', await ev("(function(){var w=document.querySelector('.uis-canvaswrap');return w.scrollLeft+'x'+w.scrollTop})()"))
await send('Input.dispatchKeyEvent',{type:'keyDown',code:'Space',key:' ',windowsVirtualKeyCode:32})
await sleep(200)
await send('Input.dispatchMouseEvent',{type:'mousePressed',x:c0.x,y:c0.y,button:'left',buttons:1,clickCount:1})
await sleep(120)
for(let i=1;i<=4;i++){await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:c0.x-20*i,y:c0.y-15*i,button:'left',buttons:1});await sleep(90)}
await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:c0.x-80,y:c0.y-60,button:'left',buttons:0,clickCount:1})
await send('Input.dispatchKeyEvent',{type:'keyUp',code:'Space',key:' ',windowsVirtualKeyCode:32})
await sleep(300)
console.log('scroll1', await ev("(function(){var w=document.querySelector('.uis-canvaswrap');return w.scrollLeft+'x'+w.scrollTop})()"))
console.log('panClass', await ev("document.querySelector('.uis-canvaswrap').className"))
console.log('errs',errs.length)
ws.close();process.exit(0)
