import fs from 'node:fs'
const F = 'ui-preview/test-mine-preset.mjs'
let s = fs.readFileSync(F, 'utf8')
const anchor = `const before = await evalJs(`
const shotCode = `await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true }).then((r) => {
  fs.writeFileSync('ui-preview/shots/42-v11-presets.png', Buffer.from(r.result.data, 'base64'))
})
console.log('saved 42-v11-presets.png')

`
if (!s.includes("saved 42-v11-presets.png")) {
  if (!s.includes(anchor)) throw new Error('anchor missing')
  s = s.replace(anchor, shotCode + anchor)
  fs.writeFileSync(F, s, 'utf8')
}
console.log('ok')
