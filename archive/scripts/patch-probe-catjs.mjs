import fs from 'node:fs'
const F = 'ui-preview/probe-catjs.mjs'
let s = fs.readFileSync(F, 'utf8')
const a = `const target = list.find((t) => t.type === 'page') || list[0]
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((r) => { if (ws.readyState === 1) r(); else ws.addEventListener('open', () => r()) })`
const b = `const pages = list.filter((t) => t.type === 'page')
console.log('pages', pages.map((t) => t.url.slice(0, 60)))
const target = pages.find((t) => t.url.includes('60661')) || pages[0]
console.log('target', target && target.url.slice(0, 60), 'ws?', !!(target && target.webSocketDebuggerUrl))
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((r) => {
  const to = setTimeout(() => { console.log('ws timeout', ws.readyState); r() }, 8000)
  if (ws.readyState === 1) { clearTimeout(to); r() } else ws.addEventListener('open', () => { clearTimeout(to); console.log('ws open'); r() })
})`
if (!s.includes(a)) throw new Error('anchor missing')
fs.writeFileSync(F, s.replace(a, b), 'utf8')
console.log('patched')
