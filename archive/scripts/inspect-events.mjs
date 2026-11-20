import fs from 'node:fs'
const s = fs.readFileSync('plugin/client.js', 'utf8')
const i = s.indexOf("data-preset-act]")
console.log('at', i)
console.log(s.slice(i - 700, i + 900))
console.log('---- pageSnap ----')
const j = s.indexOf('function pageSnap')
console.log(s.slice(j, j + 700))
