import fs from 'node:fs'
const F = 'ui-preview/probe-cat-save4.mjs'
let s = fs.readFileSync(F, 'utf8')
const a = `await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true }).then((r) => {`
const b = `await ev(\`(function(){var c=document.querySelector('[data-cat-act="put"]');if(c)c.scrollIntoView({block:'center'});return 1})()\`)
await sleep(400)
await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true }).then((r) => {`
if (!s.includes("scrollIntoView({block:'center'});return 1})()\`))\nawait sleep(400)")) s = s.replace(a, b)
fs.writeFileSync(F, s, 'utf8')
console.log('ok')
