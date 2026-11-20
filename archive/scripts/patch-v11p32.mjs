import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
function rep(a, b) {
  if (s.split(a).length - 1 !== 1) throw new Error('anchor: ' + a.slice(0, 50))
  s = s.replace(a, b)
}
rep('.uis-pagetab.add{padding:0 8px;color:#8d97a8;font-size:14px}',
    '.uis-pagetab.add{padding:0 8px;color:#8d97a8;font-size:14px;position:sticky;right:0;z-index:2;background:#171b23}.uis-pages .uis-pagetab.add:nth-last-child(2){right:92px}')
fs.writeFileSync(F, s, 'utf8')
console.log('ok', s.length)
