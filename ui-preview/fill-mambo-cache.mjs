// 预填 EAC 曼波声线下载缓存：按 mambo-preset.json 逐项下载到 downloads/mambo-v1，
// 文件名/字节数/SHA-256 与清单一致时，EAC 再次点击安装会直接命中缓存。
// 用法：node --use-system-ca fill-mambo-cache.mjs
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { pipeline } from 'node:stream/promises'
import { Readable } from 'node:stream'

const ROOT = 'C:\\Users\\Administrator\\.dsh\\profiles\\desktop\\node_modules\\eac-design-world'
const preset = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'mambo-preset.json'), 'utf8'))
const DATA = path.join(process.env.LOCALAPPDATA, 'EAC-design-world', 'voice')
const CACHE = path.join(DATA, 'downloads', 'mambo-v1')
fs.mkdirSync(CACHE, { recursive: true })

const log = (m) => console.log(m)
const hashFile = async (p) => {
  const h = crypto.createHash('sha256')
  for await (const chunk of fs.createReadStream(p)) h.update(chunk)
  return h.digest('hex')
}

for (const asset of preset.assets) {
  const target = path.join(CACHE, asset.filename)
  const part = target + '.part'
  const have = fs.existsSync(target) ? fs.statSync(target).size : -1
  if (have === asset.bytes && (await hashFile(target)) === asset.sha256) {
    log(`SKIP  ${asset.filename} 已有且校验通过`)
    continue
  }
  const started = Date.now()
  log(`GET   ${asset.filename} (${(asset.bytes / 1048576).toFixed(1)} MB) ← ${asset.url}`)
  const res = await fetch(asset.url, { redirect: 'follow' })
  if (!res.ok || !res.body) throw new Error(`HTTP ${res.status} for ${asset.url}`)
  await pipeline(Readable.fromWeb(res.body), fs.createWriteStream(part))
  const size = fs.statSync(part).size
  if (size !== asset.bytes) throw new Error(`${asset.filename} 大小不符：期望 ${asset.bytes} 实得 ${size}`)
  const digest = await hashFile(part)
  if (digest !== asset.sha256) throw new Error(`${asset.filename} SHA-256 不符：期望 ${asset.sha256} 实得 ${digest}`)
  fs.renameSync(part, target)
  const secs = (Date.now() - started) / 1000
  log(`OK    ${asset.filename} ${(asset.bytes / 1048576).toFixed(1)} MB in ${secs.toFixed(1)}s (${(asset.bytes / 1048576 / secs).toFixed(2)} MB/s)`)
}
log('ALL DONE')
