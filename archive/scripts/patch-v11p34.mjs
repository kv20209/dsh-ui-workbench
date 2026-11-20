import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
function rep(a, b) {
  const n = s.split(a).length - 1
  if (n !== 1) throw new Error('anchor x' + n + ': ' + a.slice(0, 60))
  s = s.replace(a, b)
}

// 1) 更紧凑的两列网格
rep('.uis-pgrid{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:10px}',
  '.uis-pgrid{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:8px 10px 10px}')

// 2) 卡片本体：更矮、更紧凑
rep('.uis-pcard{display:flex;flex-direction:column;gap:4px;align-items:flex-start;text-align:left;min-height:76px;padding:10px;border-radius:10px;border:1px solid #2a3242;background:#1a202b;color:#cfd6e4;font-family:inherit;cursor:pointer}',
  '.uis-pcard{display:flex;flex-direction:column;gap:2px;align-items:flex-start;text-align:left;min-height:0;padding:8px 9px 7px;border-radius:9px;border:1px solid #2a3242;background:#1a202b;color:#cfd6e4;font-family:inherit;cursor:pointer;transition:border-color .12s,background .12s,transform .08s}')
rep('.uis-pcard:hover{border-color:#4f7cff;background:#1d2534}',
  '.uis-pcard:hover{border-color:#4f7cff;background:#1e2634}.uis-pcard:active{transform:scale(.985)}')

// 3) 文案：标题 12px、说明单行省略、动作 hover 才显形
rep('.uis-pcard b{font-size:12.5px;color:#e7edf7}',
  '.uis-pcard b{font-size:12px;line-height:16px;color:#e7edf7;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}')
rep('.uis-pcard small{font-size:10.5px;color:#7b8496;line-height:1.4}',
  '.uis-pcard small{font-size:10px;color:#78829a;line-height:14px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}')
rep('.uis-pcard i{font-style:normal;font-size:10px;color:#4f7cff;margin-top:auto}',
  '.uis-pcard i{font-style:normal;font-size:10px;color:#7f9bff;margin-top:1px;opacity:0;transition:opacity .12s}.uis-pcard:hover i{opacity:1}')

fs.writeFileSync(F, s, 'utf8')
console.log('ok', s.length)
