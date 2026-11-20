import fs from 'node:fs'
const cookie=JSON.parse(fs.readFileSync('auth-cookie.json','utf8')); const sleep=(ms)=>new Promise(r=>setTimeout(r,ms))
const t=await (await fetch('http://127.0.0.1:9422/json/new?'+encodeURIComponent('about:blank'),{method:'PUT'})).json()
const ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r)
let id=0;const pend=new Map();const errs=[]
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);return}if(m.method==='Runtime.exceptionThrown')errs.push(m.params.exceptionDetails.text)}
const send=(m,p={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method:m,params:p}))})
const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});return r.result&&r.result.result?r.result.result.value:null}
await send('Runtime.enable');await send('Page.enable');await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride',{width:1500,height:950,deviceScaleFactor:1,mobile:false})
await send('Network.setCookie',{name:cookie.name,value:cookie.value,domain:'127.0.0.1',path:'/'})
await send('Page.navigate',{url:cookie.url});await sleep(2600)
await ev("localStorage.removeItem('dsh-ui-studio:doc:v1');1"); await send('Page.reload'); await sleep(2600)
await ev("Array.from(document.querySelectorAll('button')).forEach(function(n){if(n.textContent.trim()==='UI 工作台')n.click()});1");await sleep(900)
await ev("(function(){var t=Array.from(document.querySelectorAll('.uis-tab')).filter(function(n){return n.textContent.trim()==='预设'})[0];if(t)t.click();return !!t})()");await sleep(600)
console.log('cards', await ev("document.querySelectorAll('.uis-pcard').length"))
const before=await ev("document.querySelectorAll('.uis-canvas > .uis-el').length")
const ok=await ev("(function(){var c=document.querySelector('[data-add=\"preset:list\"]'); if(c){c.click();return true} return false})()")
await sleep(1000)
console.log('clicked',ok,'before',before,'after',await ev("document.querySelectorAll('.uis-canvas > .uis-el').length"))
console.log('charts', await ev("document.querySelectorAll('.uis-canvas .e-chart').length"))
console.log('btnColors', await ev("Array.from(document.querySelectorAll('.uis-canvas .e-btn')).map(function(n){return getComputedStyle(n).backgroundColor}).join(',')"))
console.log('errs',errs.length)
ws.close();process.exit(0)
