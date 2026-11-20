import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
function rep(a, b) {
  if (s.split(a).length - 1 !== 1) throw new Error('anchor: ' + a.slice(0, 40))
  s = s.replace(a, b)
}
rep('.uis-ptrack{position:absolute;left:0;right:0;bottom:0;height:4px;',
    '.uis-ptrack{position:absolute;left:0;width:0;bottom:0;height:4px;')
rep('.uis-top{height:50px;flex:0 0 auto;display:flex;align-items:center;gap:10px;padding:0 12px;',
    '.uis-top{position:relative;height:50px;flex:0 0 auto;display:flex;align-items:center;gap:10px;padding:0 12px;')
fs.writeFileSync(F, s, 'utf8')
console.log('ok', s.length)
