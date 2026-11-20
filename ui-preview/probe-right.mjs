import fs from 'node:fs'
const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json','utf8'))
const BASE=(cookie.url||'http://127.0.0.1:60661').replace(/\/$/,'')
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms))
const tabs=await (await fetch('http://127.0.0.1:9422/json/list')).json();const page=tabs.find(t=>t.type==='page')
const ws=new WebSocket(page.webSocketDebuggerUrl);let seq=0;const w=new Map()
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&w.has(m.id)){w.get(m.id)(m);w.delete(m.id)}}
await new Promise(r=>ws.onopen=r)
const send=(m,p)=>new Promise(r=>{const i=++seq;w.set(i,r);ws.send(JSON.stringify({id:i,method:m,params:p||{}}))})
const js=async(e)=>(await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true})).result?.result?.value
await send('Page.enable');await send('Runtime.enable')
await send('Network.setCookie',{name:cookie.name,value:cookie.value,url:BASE+'/',path:'/',httpOnly:true})
await send('Page.navigate',{url:BASE+'/?t='+Date.now()});await sleep(3200)
await js("[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='UI 工作台').click()");await sleep(2000)
const info=await js(`(function(){
 var all=[].slice.call(document.querySelectorAll('*')).filter(function(x){return x.children.length===0&&x.textContent.trim()==='\u70b9\u51fb\u8df3\u8f6c'});
 var n=all[0]; if(!n) return 'no-node';
 var chain=[]; var p=n;
 while(p&&p!==document.body){var st=getComputedStyle(p); if(p.scrollHeight>p.clientHeight+2) chain.push({cls:p.className,oy:st.overflowY,sh:p.scrollHeight,ch:p.clientHeight}); p=p.parentElement}
 return {txt:n.textContent.slice(0,20),chain:chain}
})()`)
console.log(JSON.stringify(info))
ws.close();process.exit(0)
