import fs from 'node:fs'
import http from 'node:http'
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
const list = await get('/json/list')
const tab = list.filter((t) => t.type === 'page')[0]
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
const ev = async (x) => (await send('Runtime.evaluate', { expression: x, returnByValue: true })).result?.value
const doc = await ev(`(function(){
  var raw=localStorage.getItem('dsh-ui-studio:doc:v1');
  if(!raw) return null;
  var d=JSON.parse(raw);
  return {keys:Object.keys(d), sampleEl:(d.els||[])[0], pageCount:(d.pages||[]).length, p0:(d.pages||[])[0] && {keys:Object.keys(d.pages[0]), name:d.pages[0].name}};
})()`)
console.log(JSON.stringify(doc, null, 2).slice(0, 1600))
ws.close()
process.exit(0)
