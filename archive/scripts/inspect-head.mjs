import fs from 'node:fs'
const s = fs.readFileSync('plugin/client.js', 'utf8')
const re = /kind === 'head'/g
let m
while ((m = re.exec(s))) {
  console.log('--- at', m.index)
  console.log(s.slice(m.index - 120, m.index + 420).replace(/\n/g, '\n'))
  break
}
