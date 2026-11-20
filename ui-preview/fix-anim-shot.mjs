import fs from 'node:fs'
const p = 'ui-preview/test-export-anim.mjs'
let s = fs.readFileSync(p, 'utf8')

const a = "await sleep(90)\n"
if (s.split(a).length - 1 !== 1) throw new Error('anchor sleep')
s = s.replace(a, 'await sleep(340)\n')

const b = "await c.shot('78-v11-export-anim.png')\n"
if (s.split(b).length - 1 !== 1) throw new Error('anchor shot')
s = s.replace(b, b + "await sleep(700)\nawait c.shot('79-v11-export-anim-done.png')\n")

fs.writeFileSync(p, s)
console.log('ok', s.length)
