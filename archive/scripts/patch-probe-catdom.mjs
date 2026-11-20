import fs from 'node:fs'
const F = 'ui-preview/probe-catdom.mjs'
let s = fs.readFileSync(F, 'utf8')
const a = `const ws = new WebSocket(target.webSocketDebuggerUrl)
let id = 0`
const b = `const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((r) => { if (ws.readyState === 1) r(); else ws.addEventListener('open', () => r()) })
let id = 0`
if (!s.includes(a)) throw new Error('anchor missing')
fs.writeFileSync(F, s.replace(a, b), 'utf8')
console.log('ws wait added')
