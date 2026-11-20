import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
function rep(a, b) {
  if (s.split(a).length - 1 !== 1) throw new Error('anchor: ' + a.slice(0, 50))
  s = s.replace(a, b)
}
rep('.uis-ptrack{position:absolute;left:0;width:0;bottom:0;height:4px;border-radius:2px;background:rgba(255,255,255,.05);display:none}',
    '.uis-ptrack{position:absolute;left:0;width:0;bottom:1px;height:5px;border-radius:3px;background:rgba(255,255,255,.08);display:none}')
rep('.uis-pthumb{position:absolute;left:0;top:0;height:4px;border-radius:2px;background:#39445a;cursor:pointer;transition:background .15s}',
    '.uis-pthumb{position:absolute;left:0;top:0;height:5px;border-radius:3px;background:#4a5670;cursor:pointer;transition:background .15s}')
fs.writeFileSync(F, s, 'utf8')
console.log('ok', s.length)
