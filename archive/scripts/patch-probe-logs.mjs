import fs from 'node:fs'
const F = 'ui-preview/probe-cat-save3.mjs'
let s = fs.readFileSync(F, 'utf8')
if (!s.includes('exceptionThrown')) {
  const a = `ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && waiting.has(m.id)) { const { res } = waiting.get(m.id); waiting.delete(m.id); res(m) } })`
  const b = `const logs = []
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && waiting.has(m.id)) { const { res } = waiting.get(m.id); waiting.delete(m.id); res(m) } else if (m.method === 'Runtime.exceptionThrown') { logs.push('EXC ' + JSON.stringify(m.params).slice(0, 240)) } else if (m.method === 'Log.entryAdded') { logs.push('LOG ' + m.params.entry.level + ' ' + String(m.params.entry.text).slice(0, 200)) } })`
  if (!s.includes(a)) throw new Error('anchor missing')
  s = s.replace(a, b)
  s = s.replace("await send('Page.enable'); await send('Runtime.enable')", "await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable')")
  s = s.replace("console.log('ask', await ev(`document.querySelectorAll('.uis-ask-wrap').length`))", "console.log('ask', await ev(`document.querySelectorAll('.uis-ask-wrap').length`))\nconsole.log('logs', logs.slice(-6))")
  fs.writeFileSync(F, s, 'utf8')
}
console.log('instrumented')
