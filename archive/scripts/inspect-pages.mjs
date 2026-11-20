import fs from 'node:fs'
const s = fs.readFileSync('plugin/client.js', 'utf8')
const i = s.indexOf("uis-pages")
console.log('first at', i)
console.log(s.slice(Math.max(0, i - 700), i + 900))
const j = s.indexOf("uis-pages", i + 1)
console.log('second at', j)
if (j > 0) console.log(s.slice(Math.max(0, j - 500), j + 400))
