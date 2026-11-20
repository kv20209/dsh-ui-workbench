import fs from 'node:fs'
const F = 'ui-preview/test-mine-preset.mjs'
let s = fs.readFileSync(F, 'utf8')
const a = `await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true }).then((r) => {`
const b = `await evalJs(\`(function(){var c=document.querySelector('.uis-pcard.mine');if(c)c.scrollIntoView({block:'center'});return 'ok'})()\`)
await sleep(400)
await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true }).then((r) => {`
if (!s.includes(a)) throw new Error('anchor missing')
if (!s.includes("scrollIntoView({block:'center'})")) s = s.replace(a, b)
fs.writeFileSync(F, s, 'utf8')
console.log('scroll added')
