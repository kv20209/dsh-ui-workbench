import fs from 'node:fs'
import http from 'node:http'
const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))
const get = (p) =>
  new Promise((res, rej) =>
    http
      .get('http://127.0.0.1:9422' + p, (r) => {
        let d = ''
        r.on('data', (c) => (d += c))
        r.on('end', () => res(JSON.parse(d)))
      })
      .on('error', rej),
  )
const tab = (await get('/json/list')).filter((t) => t.type === 'page')[0]
const ws = new WebSocket(tab.webSocketDebuggerUrl)
let id = 0
const pend = new Map()
const send = (m, p) =>
  new Promise((r) => {
    const i = ++id
    pend.set(i, r)
    ws.send(JSON.stringify({ id: i, method: m, params: p || {} }))
  })
ws.onmessage = (e) => {
  const m = JSON.parse(e.data)
  if (m.id && pend.has(m.id)) {
    pend.get(m.id)(m.result)
    pend.delete(m.id)
  }
}
await new Promise((r) => (ws.readyState === 1 ? r() : ws.addEventListener('open', r)))
await send('Runtime.enable')
const ev = async (x) => (await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true })).result?.value

const script = `(function(){
  var btns=[].slice.call(document.querySelectorAll('.uis-btn')).filter(function(b){return /导出包/.test(b.textContent)});
  if(!btns.length) return {err:'no btn'};
  var el=btns[0];
  var keys=Object.keys(el).filter(function(k){return k.indexOf('__react')===0});
  var out={keys:keys, hasOnClick:false, modalBefore:document.querySelectorAll('.uis-modal').length};
  var pk=keys.filter(function(k){return k.indexOf('__reactProps')===0})[0];
  if(pk && el[pk] && typeof el[pk].onClick==='function'){ out.hasOnClick=true; try{ el[pk].onClick({}) }catch(e){ out.err=String(e) } }
  out.modalAfter=document.querySelectorAll('.uis-modal').length;
  return out;
})()`
console.log('direct', await ev(script))
await new Promise((r) => setTimeout(r, 600))
console.log('modal now', await ev(`document.querySelectorAll('.uis-modal').length`))
console.log('html head', await ev(`(document.querySelector('.uis-modal')||{outerHTML:'none'}).outerHTML.slice(0,300)`))
ws.close()
process.exit(0)
