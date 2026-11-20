import fs from 'node:fs'
const cookie=JSON.parse(fs.readFileSync('auth-cookie.json','utf8')); const sleep=(ms)=>new Promise(r=>setTimeout(r,ms))
const t=await (await fetch('http://127.0.0.1:9422/json/new?'+encodeURIComponent('about:blank'),{method:'PUT'})).json()
const ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r)
let id=0;const pend=new Map()
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}}
const send=(m,p={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method:m,params:p}))})
const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});return r.result&&r.result.result?r.result.result.value:null}
await send('Runtime.enable');await send('Page.enable');await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride',{width:1200,height:800,deviceScaleFactor:1,mobile:false})
await send('Network.setCookie',{name:cookie.name,value:cookie.value,domain:'127.0.0.1',path:'/'})
await send('Page.navigate',{url:cookie.url});await sleep(2600)
const doc={w:900,h:640,pageId:'p1',pageName:'插件版',els:[{id:'el-s1',kind:'button',name:'滚动按钮',x:100,y:100,w:120,h:36,style:{anim:'fadeIn',animEnter:true,animScroll:true},props:{text:'滚动'}}],bg:'#fff',layGroups:[],anims:[]}
await ev("localStorage.setItem('dsh-ui-studio:doc:v1', JSON.stringify("+JSON.stringify(doc)+"));1")
await send('Page.reload');await sleep(2600)
await ev("Array.from(document.querySelectorAll('button')).forEach(function(n){if(n.textContent.trim()==='UI 工作台')n.click()});1");await sleep(900)
console.log('node',await ev("(function(){var e=document.querySelector('.uis-canvas > .uis-el');var s=getComputedStyle(e);return {tl:s.animationTimeline,name:s.animationName,range:s.animationRange}})()"))
ws.close();process.exit(0)
