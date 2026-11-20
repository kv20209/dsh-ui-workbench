import fs from 'node:fs'
const F = 'ui-preview/shot-v11p.mjs'
let s = fs.readFileSync(F, 'utf8')
const a = "const BASE = 'http://127.0.0.1:56118'"
const b = "const BASE = (cookie.url || 'http://127.0.0.1:60661').replace(/\\/$/, '')"
if (!s.includes(a)) throw new Error('anchor missing: BASE')
// cookie 先读再定义 BASE
s = s.replace("const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))\n" + a,
  "const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))\n" + b)
fs.writeFileSync(F, s, 'utf8')
console.log('BASE =', b)
