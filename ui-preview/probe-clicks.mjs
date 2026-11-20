import fs from 'node:fs'
const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json','utf8'))
const BASE=(cookie.url||'http://127.0.0.1:60661').replace(/\/$/,'')
const CDP='http://127.0.0.1:9422'
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms))
const tabs=await (await fetch(CDP+'/json/list')).json();const page=tabs.find(t=>t.type==='page')
const ws=new WebSocket(page.webSocketDebuggerUrl);let seq=0;const w=new Map()
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&w.has(m.id)){w.get(m.id)(m);w.delete(m.id)}}
await new Promise(r=>ws.onopen=r)
const send=(m,p)=>new Promise(r=>{const i=++seq;w.set(i,r);ws.send(JSON.stringify({id:i,method:m,params:p||{}}))})
const js=async(e)=>(await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true})).result?.result?.value
await send('Page.enable');await send('Runtime.enable')
await send('Network.setCookie',{name:cookie.name,value:cookie.value,url:BASE+'/',path:'/',httpOnly:true})
await send('Page.navigate',{url:BASE+'/?t='+Date.now()});await sleep(3500)
await js("[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='UI 工作台').click()");await sleep(2200)
console.log('els:',await js("(function(){var d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}');var p=(d.pages||[])[0]||{};return (p.els||[]).map(function(e){return {id:e.id,kind:e.kind,x:e.x,y:e.y,w:e.w,h:e.h,text:(e.props||{}).text||''}}).filter(function(e){return e.kind==='button'})})()"))
console.log('hit:',await js("(function(){var e=document.querySelector('[data-el]');var all=[].slice.call(document.querySelectorAll('[data-el]'));var ids=all.map(function(x){return x.getAttribute('data-el')});return {n:all.length,ids:ids.slice(0,12)}})()"))
const boxes=await js("(function(){var out=[];[].slice.call(document.querySelectorAll('[data-el]')).forEach(function(e){var r=e.getBoundingClientRect();out.push({id:e.getAttribute('data-el'),k:e.getAttribute('data-kind'),cx:Math.round(r.left+r.width/2),cy:Math.round(r.top+r.height/2),w:Math.round(r.width),h:Math.round(r.height)})});return out})()")
console.log('boxes:',JSON.stringify((boxes||[]).slice(-6)))
ws.close();process.exit(0)
