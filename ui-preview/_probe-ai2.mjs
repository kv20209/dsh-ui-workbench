import fs from 'node:fs'
const cookie=JSON.parse(fs.readFileSync('auth-cookie.json','utf8')); const sleep=(ms)=>new Promise(r=>setTimeout(r,ms))
const t=await (await fetch('http://127.0.0.1:9422/json/new?'+encodeURIComponent('about:blank'),{method:'PUT'})).json()
const ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r)
let id=0;const pend=new Map()
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}}
const send=(m,p={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method:m,params:p}))})
const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});return r.result&&r.result.result?r.result.result.value:null}
await send('Runtime.enable');await send('Page.enable');await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride',{width:1400,height:900,deviceScaleFactor:1,mobile:false})
await send('Network.setCookie',{name:cookie.name,value:cookie.value,domain:'127.0.0.1',path:'/'})
await send('Page.navigate',{url:cookie.url});await sleep(2600)
await ev("localStorage.removeItem('dsh-ui-studio:ai:v1');1")
await ev("Array.from(document.querySelectorAll('button')).forEach(function(n){if(n.textContent.trim()==='UI 工作台')n.click()});1")
await sleep(1800)
console.log('tabs', await ev("document.querySelectorAll('.uis-tab').length"))
const names = await ev("Array.from(document.querySelectorAll('.uis-tab')).map(function(n){return n.textContent.trim()})")
console.log('names', JSON.stringify(names))
for (const nm of names) {
  await ev("(function(){var t=Array.from(document.querySelectorAll('.uis-tab')).filter(function(n){return n.textContent.trim()==="+JSON.stringify(nm)+"})[0]; if(t) t.click(); return 1})()")
  await sleep(500)
  const onTab = await ev("document.querySelector('.uis-tab.on') ? document.querySelector('.uis-tab.on').textContent.trim() : '?'")
  const info = await ev("JSON.stringify({ai:document.querySelectorAll('[data-ai]').length, vals:Array.from(document.querySelectorAll('[data-ai]')).map(function(n){return n.getAttribute('data-ai')+'='+n.value})})")
  console.log(nm, 'on='+onTab, info)
}
ws.close();process.exit(0)
