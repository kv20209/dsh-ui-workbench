// 诊断：CDP 各步骤是否可达
import { appendFileSync, writeFileSync } from 'node:fs'
const LOG = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/ui-preview/dbg.log'
writeFileSync(LOG, '')
const log = (m) => appendFileSync(LOG, `${new Date().toISOString()} ${m}\n`)
const PORT = 9422
log('start')
try {
  const r = await fetch(`http://127.0.0.1:${PORT}/json/version`, { signal: AbortSignal.timeout(3000) })
  log('version ok ' + r.status)
  const j = await r.json()
  log('browser ' + j.Browser)
} catch (e) { log('version failed ' + e.message); process.exit(1) }

try {
  const url = 'file:///C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/ui-preview/mockups.html?view=main'
  const r = await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(url)}`, { method: 'PUT', signal: AbortSignal.timeout(5000) })
  log('new target status ' + r.status)
  const t = await r.json()
  log('target id ' + t.id + ' ws ' + t.webSocketDebuggerUrl)
  const ws = new WebSocket(t.webSocketDebuggerUrl)
  ws.addEventListener('open', () => log('ws open'))
  ws.addEventListener('error', (e) => log('ws error ' + (e.message || 'err')))
  ws.addEventListener('close', (e) => log('ws close ' + e.code + ' ' + e.reason))
  ws.addEventListener('message', (ev) => log('ws msg ' + String(ev.data).slice(0, 120)))
  await new Promise((res) => setTimeout(res, 1500))
  log('state ' + ws.readyState)
  ws.send(JSON.stringify({ id: 1, method: 'Page.enable', params: {} }))
  await new Promise((res) => setTimeout(res, 1500))
  log('after send state ' + ws.readyState)
} catch (e) { log('target failed ' + e.message) }
log('end')
process.exit(0)
