import fs from 'node:fs'
const s = fs.readFileSync('plugin/client.js', 'utf8')
const i = s.indexOf('function bindSelection()')
console.log(s.slice(i, i + 1500))
