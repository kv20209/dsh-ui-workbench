import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
function rep(a, b) {
  const n = s.split(a).length - 1
  if (n !== 1) throw new Error('anchor x' + n + ': ' + a.slice(0, 70))
  s = s.replace(a, b)
}
rep('.uis-pcard:hover{border-color:#4f7cff;background:#1e2634}',
    '.uis-pcard:hover{border-color:#4f7cff;background:#1e2634;box-shadow:0 2px 10px rgba(0,0,0,.25)}')
rep('.uis-pcard small{font-size:10px;color:#78829a;',
    '.uis-pcard small{font-size:10px;color:#828da6;')
rep('.uis-sub{display:flex;align-items:baseline;gap:6px;padding:10px 10px 0;',
    '.uis-sub{display:flex;align-items:baseline;gap:6px;padding:12px 10px 0;')
fs.writeFileSync(F, s, 'utf8')
console.log('ok', s.length)
