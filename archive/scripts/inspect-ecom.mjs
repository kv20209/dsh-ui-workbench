import fs from 'node:fs'
const s = fs.readFileSync('plugin/client.js', 'utf8')
const i = s.indexOf("if (key === 'ecom')")
console.log('idx', i)
console.log(s.slice(i, i + 2600))
