const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')

c = c.replace(
  `.uis-pages{display:flex;align-items:center;gap:6px;flex:1 1 auto;min-width:0;overflow-x:auto;overflow-y:hidden;padding-bottom:2px;scrollbar-width:none;-ms-overflow-style:none}`,
  `.uis-pages{display:flex;align-items:center;gap:6px;flex:1 1 300px;min-width:210px;overflow-x:auto;overflow-y:hidden;padding-bottom:2px;scrollbar-width:none;-ms-overflow-style:none}`
)

c = c.replace(
  `.uis-top>.uis-btn,.uis-top>.uis-pills{flex:0 0 auto}`,
  `.uis-top>.uis-btn{flex:0 0 auto}
.uis-top>.uis-pills{flex:0 1 auto;min-width:0;overflow-x:auto;scrollbar-width:none;-ms-overflow-style:none}
.uis-top>.uis-pills::-webkit-scrollbar{height:0;width:0}`
)

fs.writeFileSync(p, c, 'utf8')
console.log('topbar flex fixed')
