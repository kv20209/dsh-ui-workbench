const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const start = c.indexOf("colorField('背景色', doc.bg || '#ffffff'")
if (start < 0) throw new Error('start missing')
const endMarker = "'\\u25C9'),"
const end = c.indexOf(endMarker, start)
if (end < 0) throw new Error('end missing')
const block = c.slice(start, end + endMarker.length)
if (!block.includes("'uis-drop'")) throw new Error('block is not the dropper block')
const wrapped = `h('div', { className: 'uis-drow' },\n` +
`              colorField('背景色', doc.bg || '#ffffff', function (c) { docPatch({ bg: c }, 'cbg') }),\n` +
block.slice(block.indexOf("h('button', {")) + `\n            ),`
c = c.slice(0, start) + wrapped + c.slice(end + endMarker.length)
if (!c.includes('.uis-drow{')) {
  c = c.replace('.uis-drop{', '.uis-drow{display:flex;align-items:center;gap:6px}\n.uis-drow .uis-fld{flex:1;margin:0}\n.uis-drop{')
}
fs.writeFileSync(p, c, 'utf8')
console.log('wrapped inline ok')
