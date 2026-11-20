// 探针：右侧属性面板几何
import { appendFileSync, writeFileSync } from 'node:fs'
const LOG = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/ui-preview/probe.log'
writeFileSync(LOG, '')
const log = (m) => appendFileSync(LOG, m + '\n')
const PORT = 9422
const FILE = 'file:///C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/ui-preview/mockups.html?view=main'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(FILE)}`, { method: 'PUT' })).json()
const ws = new WebSocket(t.webSocketDebuggerUrl)
let seq = 0
const pending = new Map()
ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) } })
await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej) })
const send = (method, params = {}) => new Promise((res) => { const id = ++seq; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })) })
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await sleep(1000)
const expr = `(() => {
  const R = (el) => { const r = el.getBoundingClientRect(); return {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right)} }
  const q = (s) => document.querySelector(s)
  const tag = q('.rhead .tag')
  const h4span = q('.sect h4 span')
  return JSON.stringify({
    innerW: innerWidth,
    docScrollW: document.documentElement.scrollWidth,
    body: R(document.body),
    stage: R(q('.stage')),
    right: R(q('.right')),
    rhead: R(q('.rhead')),
    tag: R(tag),
    tagScrollW: tag.scrollWidth,
    h4span: R(h4span),
    sect: R(q('.sect')),
    themeRow: R(q('.theme-row')),
    lastChip: R(q('.theme-row .theme-chip:last-child')),
    swatchLast: R(q('.swatches i:last-child')),
    rightCS: { width: getComputedStyle(q('.right')).width, padRight: getComputedStyle(q('.right')).paddingRight }
  }, null, 1)
})()`
const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true })
log(r.result?.result?.value || JSON.stringify(r).slice(0, 300))
ws.close()
await fetch(`http://127.0.0.1:${PORT}/json/close/${t.id}`).catch(() => {})
