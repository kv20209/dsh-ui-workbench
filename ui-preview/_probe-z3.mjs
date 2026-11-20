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
const c0=JSON.parse(await ev("(function(){var w=document.querySelector('.uis-canvaswrap');var r=w.getBoundingClientRect();return JSON.stringify({x:Math.round(r.x+r.width*0.35),y:Math.round(r.y+r.height*0.35)})})()"))
const before=await ev("(function(){var b=document.querySelector('.uis-canvasbox');var r=b.getBoundingClientRect();return JSON.stringify({l:Math.round(r.left),t:Math.round(r.top),w:Math.round(r.width)})})()")
for(let i=0;i<4;i++){await send('Input.dispatchMouseEvent',{type:'mouseWheel',x:c0.x,y:c0.y,deltaX:0,deltaY:-120,modifiers:1});await sleep(160)}
const after=await ev("(function(){var b=document.querySelector('.uis-canvasbox');var r=b.getBoundingClientRect();return JSON.stringify({l:Math.round(r.left),t:Math.round(r.top),w:Math.round(r.width)})})()")
console.log('before',before,'after',after,'pct',await ev("(document.querySelector('.uis-zoombadge')||{}).textContent||''"))
// 双击空白 -> 适应窗口并居中
await send('Input.dispatchMouseEvent',{type:'mousePressed',x:c0.x,y:c0.y,button:'left',buttons:1,clickCount:2})
await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:c0.x,y:c0.y,button:'left',buttons:0,clickCount:2})
await sleep(500)
console.log('afterDbl', await ev("document.querySelector('.uis-canvasbox').style.transform"), await ev("(document.querySelector('.uis-zoombadge')||{}).textContent||''"))
console.log('fxNames', await ev("document.querySelectorAll('.uis-fxg > div').length"))
console.log('sliders', await ev("Array.from(document.querySelectorAll('.uis-sect')).filter(function(s){return (s.querySelector('h4')||{}).textContent&&s.querySelector('h4').textContent.indexOf('背景特效')===0}).map(function(s){return Array.from(s.querySelectorAll('.uis-xrow')).map(function(r){return r.textContent.replace(/\\s+/g,' ').slice(0,14)}).join(' | ')}).join('')"))
console.log('noteGone', await ev("!Array.from(document.querySelectorAll('.uis-note')).some(function(n){return n.textContent.indexOf('上限 120 粒子')>=0})"))
console.log('errs',errs.length)
ws.close();process.exit(0)
