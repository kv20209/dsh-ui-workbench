const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
c = c.replace("{ className: 'uis' + (pv ? ' is-pv' : ''), ref: rootRef },",
  "{ className: 'uis' + (pv ? ' is-pv' : '') + (doc.w < 500 ? ' is-compact' : ''), ref: rootRef },")
if (!c.includes('.uis.is-compact')) {
  c = c.replace('var CSS = `', `var CSS = \`
.uis.is-compact .uis-left{width:214px;flex:0 0 214px}
.uis.is-compact .uis-right{width:270px;flex:0 0 270px}
.uis.is-compact .uis-tabs{padding:0 6px}
.uis.is-compact .uis-tab{padding:0 6px;font-size:11px}
.uis.is-compact .uis-pills{gap:4px}
.uis.is-compact .uis-pill{height:24px;padding:0 6px;font-size:10.5px}
.uis.is-compact .uis-top{padding:0 8px;gap:6px}
.uis.is-compact .uis-brand small{display:none}
.uis.is-compact .uis-sect{padding:8px 0 10px}
.uis.is-compact .uis-pgrid{grid-template-columns:1fr}
.uis.is-compact .uis-stage{padding:10px 12px}`)
}
fs.writeFileSync(p, c, 'utf8')
console.log('compact mode added')
