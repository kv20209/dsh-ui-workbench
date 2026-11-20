import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
function rep(a, b) {
  const n = s.split(a).length - 1
  if (n !== 1) throw new Error('anchor x' + n + ': ' + a.slice(0, 60))
  s = s.replace(a, b)
}
rep('.uis-pgrid{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:8px 10px 10px}',
  '.uis-pgrid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px;padding:8px 10px 10px}')
rep('font-family:inherit;cursor:pointer;transition:border-color .12s,background .12s,transform .08s}',
  'font-family:inherit;cursor:pointer;min-width:0;transition:border-color .12s,background .12s,transform .08s}')
fs.writeFileSync(F, s, 'utf8')
console.log('ok', s.length)
