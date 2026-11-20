import fs from 'node:fs'
const cookie=JSON.parse(fs.readFileSync('auth-cookie.json','utf8'));const sleep=(ms)=>new Promise(r=>setTimeout(r,ms))
const t=await (await fetch('http://127.0.0.1:9422/json/new?'+encodeURIComponent('about:blank'),{method:'PUT'})).json()
const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r)
let id=0;const pend=new Map();const errs=[]
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);return}if(m.method==='Runtime.exceptionThrown')errs.push(m.params.exceptionDetails.text)}
const send=(m,p={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method:m,params:p}))})
const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});return r.result&&r.result.result?r.result.result.value:null}
await send('Runtime.enable');await send('Page.enable');await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride',{width:1400,height:900,deviceScaleFactor:1,mobile:false})
await send('Network.setCookie',{name:cookie.name,value:cookie.value,domain:'127.0.0.1',path:'/'})
await send('Page.navigate',{url:cookie.url});await sleep(2600)
await ev("Array.from(document.querySelectorAll('button')).forEach(function(n){if(n.textContent.trim()==='UI 工作台')n.click()});1");await sleep(1400)
await ev("(function(){var b=document.querySelector('.uis-pagetab.add'); if(b) b.click(); return 1})()");await sleep(800)
await ev("(function(){var b=document.querySelector('.uis-pagetab.add'); if(b) b.click(); return 1})()");await sleep(800)
const info=await ev("(function(){var p=document.querySelector('.uis-pages'); var on=document.querySelector('.uis-pagetab.on'); var r=on.getBoundingClientRect(); var pr=p.getBoundingClientRect(); return JSON.stringify({scrollW:p.scrollWidth,clientW:p.clientWidth,onLeft:Math.round(r.left),onRight:Math.round(r.right),panelLeft:Math.round(pr.left),panelRight:Math.round(pr.right),tabs:document.querySelectorAll('.uis-pagetab').length})})()")
console.log('pages',info,'errs',errs.length)
await ev("(function(){document.querySelectorAll('div').forEach(function(d){var s=getComputedStyle(d);if(s.position==='fixed'&&Number(s.zIndex)>=10){var r=d.getBoundingClientRect();if(r.left>innerWidth-420&&r.top>innerHeight-420)d.style.display='none'}});return 1})()")
const shot=await send('Page.captureScreenshot',{format:'png',clip:{x:0,y:0,width:1400,height:120,scale:1}})
fs.writeFileSync('shots/71-pagetab-topbar.png',Buffer.from(shot.result.data,'base64'))
console.log('saved 71-pagetab-topbar.png')
ws.close();process.exit(0)
