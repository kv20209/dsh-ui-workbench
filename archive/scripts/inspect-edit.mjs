import fs from 'node:fs'
const s = fs.readFileSync('plugin/client.js', 'utf8')
const needle = "className: 'uis-edit'"
let idx = []
let i = -1
while ((i = s.indexOf(needle, i + 1)) > 0) idx.push(i)
console.log('hits', idx.length)
idx.forEach((k) => console.log('---\n' + s.slice(k - 700, k + 1400)))
