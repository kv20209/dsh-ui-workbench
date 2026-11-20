const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const lines = c.split('\n')
let n = 0
for (let i = 0; i < lines.length; i++) {
  if (lines[i].startsWith('.uis-seg div{height:26px;')) {
    lines[i] = '.uis-seg div{height:28px;padding:0 6px;border-radius:7px;border:1px solid #2a3446;background:#1b2230;display:grid;place-items:center;font-size:11.5px;color:#c3ccdb;cursor:pointer;transition:background .12s ease,border-color .12s ease,color .12s ease,transform .08s ease}'
    n++
  } else if (lines[i].startsWith('.uis-seg div:hover{')) {
    lines[i] = '.uis-seg div:hover{background:#212b3c;border-color:#4f7cff;color:#e7eaf2}'
    n++
  } else if (lines[i].startsWith('.uis-seg div.on{')) {
    lines[i] = '.uis-seg div.on{background:#2f5fd0;border-color:#2f5fd0;color:#fff;font-weight:600}'
    n++
  } else if (lines[i].startsWith('.uis-seg>div{min-width:0;')) {
    lines[i] = lines[i] + '\n.uis-seg div:active{transform:translateY(1px)}'
    n++
  }
}
c = lines.join('\n')
fs.writeFileSync(p, c, 'utf8')
console.log('patched lines', n)
