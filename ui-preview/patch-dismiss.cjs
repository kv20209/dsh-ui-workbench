const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const rep1 = (from, to, label) => {
  const i = c.indexOf(from)
  if (i < 0) throw new Error('missing: ' + label)
  c = c.slice(0, i) + to + c.slice(i + from.length)
}

// 1) Esc 依次关闭：取色器 → 导出弹窗 → 原有逻辑
rep1("        if (event.key === 'Escape') {\n          if (pvPop) { closeExpand(); return }",
`        if (event.key === 'Escape') {
          if (pick) { setPick(null); return }
          if (exp && exp.open) { setExp(function (p) { return Object.assign({}, p, { open: false }) }); return }
          if (pvPop) { closeExpand(); return }`, 'esc chain')


fs.writeFileSync(p, c, 'utf8')
console.log('patched esc only')
