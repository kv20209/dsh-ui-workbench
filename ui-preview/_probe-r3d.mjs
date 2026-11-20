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
const doc = {w:900,h:640,pageId:'p1',pageName:'插件版',els:[
 {id:'el-a',kind:'button',name:'带跳转按钮',x:300,y:300,w:120,h:36,style:{link:{mode:'page',page:'p1'}},props:{text:'点我跳'}}],
 bg:'#ffffff',theme:null,layGroups:[],anims:[]}
await ev("localStorage.setItem('dsh-ui-studio:doc:v1', JSON.stringify(" + JSON.stringify(doc) + ")); 1")
await send('Page.reload',{}); await sleep(2600)
await ev("Array.from(document.querySelectorAll('button')).forEach(function(n){ if(n.textContent.trim()==='UI 工作台') n.click() });1"); await sleep(900)
await ev("(function(){var b=document.querySelector('.uis-btn.primary'); if(b) b.click(); return !!b})()"); await sleep(1200)
await ev("(function(){var b=Array.from(document.querySelectorAll('.uis-modal *')).filter(function(n){return n.children.length===0&&n.textContent.trim()==='开始导出'})[0]; if(b) b.click(); return !!b})()")
await sleep(2500)
console.log('msg', await ev("(function(){var n=document.querySelector('.uis-modal'); return n?n.textContent.replace(/\\s+/g,' ').slice(-60):'none'})()"))
console.log('errs',errs.length)
ws.close();process.exit(0)
