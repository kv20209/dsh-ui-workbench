import fs from 'node:fs'
const F = 'ui-preview/probe-cat-save.mjs'
let s = fs.readFileSync(F, 'utf8')
const anchor = `const rows = await ev(`
const dbg = `console.log('tabs', await ev(\`[...document.querySelectorAll('.uis-tab,.uis-nav div, .uis-tabs div')].map(function(n){return (n.textContent||'').trim()}).filter(Boolean).slice(0,12)\`))
`
if (!s.includes("console.log('tabs'")) s = s.replace(anchor, dbg + anchor)
fs.writeFileSync(F, s, 'utf8')
console.log('dbg inserted', s.includes("console.log('tabs'"))
