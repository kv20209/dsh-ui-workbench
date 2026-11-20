import fs from 'node:fs'
const cookie = JSON.parse(fs.readFileSync('auth-cookie.json','utf8'))
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms))
const t=await (await fetch('http://127.0.0.1:9422/json/new?'+encodeURIComponent('about:blank'),{method:'PUT'})).json()
const ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r)
let id=0; const pend=new Map(); const errs=[]
ws.onmessage=(e)=>{const m=JSON.parse(e.data); if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);return} if(m.method==='Runtime.exceptionThrown')errs.push(m.params.exceptionDetails.text)}
const send=(m,p={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method:m,params:p}))})
const ev=async(x)=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});return r.result&&r.result.result?r.result.result.value:null}
await send('Runtime.enable');await send('Page.enable');await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride',{width:1500,height:950,deviceScaleFactor:1,mobile:false})
await send('Network.setCookie',{name:cookie.name,value:cookie.value,domain:'127.0.0.1',path:'/'})
await send('Page.navigate',{url:cookie.url}); await sleep(2600)
await ev("Array.from(document.querySelectorAll('button')).forEach(function(n){ if(n.textContent.trim()==='UI 工作台') n.click() });1"); await sleep(900)
console.log('dropBtn', await ev("!!document.querySelector('.uis-drop')"), 'api', await ev("typeof window.EyeDropper"))
await ev("(function(){var s=Array.from(document.querySelectorAll('.uis-sect')).filter(function(n){return ((n.querySelector('h4')||{}).textContent||'').indexOf('画布背景')===0})[0]; if(!s) return 0; var p=s.parentElement; while(p&&p.scrollHeight<=p.clientHeight+4)p=p.parentElement; if(p){var r=s.getBoundingClientRect(),pr=p.getBoundingClientRect(); p.scrollTop+=(r.top-pr.top)-40} return 1})()")
await sleep(500)
await ev("(function(){ document.querySelectorAll('div').forEach(function(d){ var st=getComputedStyle(d); if(st.position==='fixed'&&Number(st.zIndex)>=10){ var r=d.getBoundingClientRect(); if(r.left>innerWidth-420&&r.top>innerHeight-420) d.style.display='none' } }); return 1 })()")
await sleep(200)
const shot=await send('Page.captureScreenshot',{format:'png'})
fs.writeFileSync('shots/69-app-p29-dropper.png',Buffer.from(shot.result.data,'base64'))
console.log('errs',errs.length)
ws.close();process.exit(0)
