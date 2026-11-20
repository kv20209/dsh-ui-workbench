import fs from 'node:fs'
const p = 'C:/Users/Administrator/Desktop/dsh-ui-studio-导出/index.html'
const s = fs.readFileSync(p, 'utf8')
console.log('bytes', s.length)
console.log('has keyframes uis-fadeIn:', s.indexOf('@keyframes uis-fadeIn') >= 0)
console.log('keyframes count:', (s.match(/@keyframes uis-/g) || []).length)
const key = 'data-el="t1"'
const i = s.indexOf(key)
console.log('t1 at', i)
if (i > 0) console.log(s.slice(Math.max(0, i - 300), i + 120))
