import fs from 'node:fs'
const F = 'plugin/index.js'
let s = fs.readFileSync(F, 'utf8')
const before = s.length
const anchor = `  route('/dsh-ui-studio/ai', async (req, res) => {`
if (s.split(anchor).length - 1 !== 1) throw new Error('bad anchor')
const add = `  route('/dsh-ui-studio/open-folder', async (req, res) => {
    if (req.method !== 'POST') return json(res, 405, { ok: false, message: '只接受 POST' })
    let payload
    try {
      payload = JSON.parse((await readBody(req)) || '{}')
    } catch (error) {
      return json(res, 400, { ok: false, message: '请求体不是合法 JSON' })
    }
    const dir = resolveTarget(payload.dir)
    const { spawn } = await import('node:child_process')
    const cmd =
      process.platform === 'win32'
        ? ['cmd', ['/c', 'start', '', dir]]
        : process.platform === 'darwin'
          ? ['open', [dir]]
          : ['xdg-open', [dir]]
    spawn(cmd[0], cmd[1], { detached: true, stdio: 'ignore' }).unref()
    json(res, 200, { ok: true, dir })
  })

`
s = s.replace(anchor, add + anchor)
fs.writeFileSync(F, s)
console.log('patched', before, '->', s.length)
