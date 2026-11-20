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
const rect=await ev("(function(){var w=document.querySelector('.uis-canvaswrap'); if(!w) return null; var r=w.getBoundingClientRect(); return JSON.stringify({x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)})})()")
const pt=JSON.parse(rect||'{}')
console.log('center',JSON.stringify(pt))
console.log('pct0', await ev("(document.querySelector('.uis-zoombadge')||{}).textContent||''"))
for (let i=0;i<4;i++){ await send('Input.dispatchMouseEvent',{type:'mouseWheel',x:pt.x,y:pt.y,deltaX:0,deltaY:-120,modifiers:1}); await sleep(220) }
console.log('pctAlt+', await ev("(document.querySelector('.uis-zoombadge')||{}).textContent||''"))
for (let i=0;i<6;i++){ await send('Input.dispatchMouseEvent',{type:'mouseWheel',x:pt.x,y:pt.y,deltaX:0,deltaY:120,modifiers:1}); await sleep(200) }
console.log('pctAlt-', await ev("(document.querySelector('.uis-zoombadge')||{}).textContent||''"))
await send('Input.dispatchMouseEvent',{type:'mouseWheel',x:pt.x,y:pt.y,deltaX:0,deltaY:-120,modifiers:0}); await sleep(300)
console.log('pctNoAlt', await ev("(document.querySelector('.uis-zoombadge')||{}).textContent||''"))
await ev("document.querySelectorAll('.uis-zoombadge .zbtn')[2].click()"); await sleep(400)
console.log('pctFit', await ev("(document.querySelector('.uis-zoombadge')||{}).textContent||''"))
console.log('errs',errs.length)
await ev("(function(){document.querySelectorAll('div').forEach(function(d){var s=getComputedStyle(d);if(s.position==='fixed'&&Number(s.zIndex)>=10){var r=d.getBoundingClientRect();if(r.left>innerWidth-420&&r.top>innerHeight-420)d.style.display='none'}});return 1})()")
const shot=await send('Page.captureScreenshot',{format:'png'})
fs.writeFileSync('shots/75-app-p34-zoom.png',Buffer.from(shot.result.data,'base64'))
console.log('saved75')
ws.close();process.exit(0)
