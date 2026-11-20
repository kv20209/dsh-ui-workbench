import fs from 'node:fs'
const f = 'ui-preview/probe-right.mjs'
let s = fs.readFileSync(f, 'utf8')
const a = "x.children.length===0&&x.textContent.indexOf('\\u70b9\\u51fb\\u8df3\\u8f6c')>=0"
if (s.indexOf(a) < 0) throw new Error('anchor missing')
s = s.replace(a, "x.children.length===0&&x.textContent.trim()==='\\u70b9\\u51fb\\u8df3\\u8f6c'")
fs.writeFileSync(f, s, 'utf8')
console.log('ok')
