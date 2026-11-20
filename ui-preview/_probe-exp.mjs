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
await ev("(function(){var b=document.querySelector('.uis-btn.primary'); if(b) b.click(); return 1})()");await sleep(1200)
// 改目录到自定义路径
const dir='C:/Users/Administrator/Desktop/ui-exp-test'
await ev(`(function(){var i=document.querySelector('.uis-modal input'); if(!i) return 'no-input'; var set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; set.call(i, ${JSON.stringify(dir)}); i.dispatchEvent(new Event('input',{bubbles:true})); return i.value})()`)
await sleep(500)
const sub=await ev("(function(){var s=document.querySelector('.uis-modal .sub:nth-of-type(2)'); return document.querySelector('.uis-modal').innerText.split('\\n').filter(function(x){return x.indexOf('自动新建一个文件夹')>=0})[0]||''})()")
await ev("Array.from(document.querySelectorAll('.uis-modal *')).forEach(function(n){ if(n.textContent.trim()==='开始导出') n.click() })")
await sleep(3500)
const msg=await ev("document.querySelector('.uis-modal')?document.querySelector('.uis-modal').innerText.replace(/\\n+/g,' | '):'closed'")
console.log('hint:',sub)
console.log('msg:',String(msg).slice(0,160))
const base='C:/Users/Administrator/Desktop/ui-exp-test'
let subs=[]
try{ subs=fs.readdirSync(base).filter(function(n){return fs.statSync(base+'/'+n).isDirectory()}) }catch(e){ console.log('base missing') }
console.log('subfolders:',JSON.stringify(subs))
subs.forEach(function(s){ console.log(s, JSON.stringify(fs.readdirSync(base+'/'+s))) })
console.log('errs',errs.length)
ws.close();process.exit(0)
