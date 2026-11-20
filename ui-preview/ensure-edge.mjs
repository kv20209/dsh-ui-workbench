import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'

const PORT = 9422
const DIR = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/'
const PROFILE = DIR + '.edge-shot'
const CANDIDATES = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
]
const exe = CANDIDATES.find((p) => existsSync(p))
if (!exe) { console.log('no browser'); process.exit(1) }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

let alive = false
try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); alive = r.ok } catch {}
if (!alive) {
  const child = spawn(exe, [
    `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`,
    '--headless=new', '--no-first-run', '--no-default-browser-check',
    '--hide-scrollbars', '--force-device-scale-factor=1', 'about:blank',
  ], { detached: true, stdio: 'ignore' })
  child.unref()
  for (let i = 0; i < 60 && !alive; i++) {
    await sleep(300)
    try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); alive = r.ok } catch {}
  }
}
console.log(alive ? 'edge ready' : 'edge not ready')
const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()
console.log('targets', list.length)
