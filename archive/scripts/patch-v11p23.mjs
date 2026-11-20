import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
let n = 0
const rep = (a, b) => {
  const c = s.split(a).length - 1
  if (c !== 1) throw new Error('anchor x' + c + ': ' + a.slice(0, 70))
  s = s.replace(a, b); n++
}

rep(
  `.uis-pages{display:flex;align-items:center;gap:6px;overflow:hidden}`,
  `.uis-pages{display:flex;align-items:center;gap:6px;flex:1 1 auto;min-width:0;overflow-x:auto;overflow-y:hidden;padding-bottom:2px;scrollbar-width:thin;scrollbar-color:#39445a transparent}
.uis-pages::-webkit-scrollbar{height:6px}
.uis-pages::-webkit-scrollbar-track{background:transparent}
.uis-pages::-webkit-scrollbar-thumb{background:#39445a;border-radius:3px}
.uis-pages::-webkit-scrollbar-thumb:hover{background:#4f7cff}
.uis-top>.uis-btn,.uis-top>.uis-pills{flex:0 0 auto}`,
)

rep(
  `.uis-pagetab{height:26px;padding:0 10px;border-radius:7px;border:1px solid #2b3342;background:#1c2230;color:#9aa4b6;font-size:12px;display:flex;align-items:center;cursor:pointer;white-space:nowrap}`,
  `.uis-pagetab{height:26px;padding:0 10px;border-radius:7px;border:1px solid #2b3342;background:#1c2230;color:#9aa4b6;font-size:12px;display:flex;align-items:center;cursor:pointer;white-space:nowrap;flex:0 0 auto}`,
)

fs.writeFileSync(F, s, 'utf8')
console.log('patched', n, 'size', s.length)
