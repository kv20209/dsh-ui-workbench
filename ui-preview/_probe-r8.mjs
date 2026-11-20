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
await ev("localStorage.removeItem('dsh-ui-studio:doc:v1');1"); await send('Page.reload'); await sleep(2600)
await ev("Array.from(document.querySelectorAll('button')).forEach(function(n){if(n.textContent.trim()==='UI 工作台')n.click()});1");await sleep(900)
await ev("(function(){var t=Array.from(document.querySelectorAll('.uis-tab')).filter(function(n){return n.textContent.trim()==='预设'})[0];if(t)t.click();return 1})()");await sleep(600)
await ev("(function(){var c=document.querySelector('[data-add=\"preset:report\"]'); if(c)c.click(); return !!c})()"); await sleep(1200)
console.log('doc', await ev("(function(){var d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}'); var els=d.els||[]; return {pages:(d.pages||[]).length, name:d.pageName, els:els.length, charts:els.filter(function(e){return e.kind==='chart'}).length, btns:els.filter(function(e){return e.kind==='button'}).map(function(e){return e.style&&e.style.bg})}})()"))
ws.close();process.exit(0)
