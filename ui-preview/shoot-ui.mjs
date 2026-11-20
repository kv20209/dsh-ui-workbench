// UI 工作台界面稿截图：4 个视图（主界面 / 动效库 / 颜色面板 / 导出弹窗）
import { spawn } from 'node:child_process'
import { writeFileSync, existsSync, mkdirSync } from 'node:fs'

const PORT = 9422
const DIR = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/'
const OUT = DIR + 'ui-preview/shots/'
const FILE = 'file:///C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/ui-preview/mockups.html'
const PROFILE = DIR + '.edge-shot'
const CANDIDATES = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe'
]
const exe = CANDIDATES.find((p) => existsSync(p))
if (!exe) { console.log('no browser'); process.exit(1) }
if (!existsSync(OUT)) mkdirSync(OUT, { recursive: true })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

let alive = false
try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); alive = r.ok } catch {}
if (!alive) {
  const child = spawn(exe, [
    `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`,
    '--headless=new', '--no-first-run', '--no-default-browser-check',
    '--hide-scrollbars', '--force-device-scale-factor=1', 'about:blank'
  ], { detached: true, stdio: 'ignore' })
  child.unref()
  for (let i = 0; i < 60 && !alive; i++) {
    await sleep(300)
    try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); alive = r.ok } catch {}
  }
}
if (!alive) { console.log('debug port not ready'); process.exit(1) }

const views = [
  ['main', '01-main'],
  ['anim', '02-anim-library'],
  ['mine', '03-my-anims'],
  ['gradient', '04-gradient-panel'],
  ['interaction', '05-interaction'],
  ['bgfx', '13-bgfx-panel'],
  ['layers', '14-layers-panel'],
  ['menu', '15-context-menu'],
  ['export', '06-export-dialog']
]

for (const [view, name] of views) {
  const url = FILE + '?view=' + view
  const target = await (await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' })).json()
  const ws = new WebSocket(target.webSocketDebuggerUrl)
  let seq = 0
  const pending = new Map()
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data)
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) }
  })
  await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej) })
  const send = (method, params = {}) => new Promise((res) => { const id = ++seq; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })) })
  await send('Runtime.enable')
  await send('Page.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
  await sleep(1400)
  if (view === 'gradient') {
    await send('Runtime.evaluate', { expression: "(()=>{const rb=document.querySelector('.rbody');const s=document.querySelectorAll('.rbody .sect')[1];if(s)rb.scrollTop=s.offsetTop-6;})()" })
    await sleep(250)
  }
  const shot = await send('Page.captureScreenshot', { format: 'png' })
  if (shot.result?.data) {
    writeFileSync(OUT + name + '.png', Buffer.from(shot.result.data, 'base64'))
    console.log('saved', name + '.png')
  } else {
    console.log('fail', name)
  }
  ws.close()
  await fetch(`http://127.0.0.1:${PORT}/json/close/${target.id}`).catch(() => {})
  await sleep(200)
}
console.log('done')
process.exit(0)
