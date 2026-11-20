const fs=require('fs')
const p='C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n')
c=c.replace(`.uis-top{position:relative;height:50px;flex:0 0 auto;display:flex;align-items:center;gap:10px;padding:0 12px;border-bottom:1px solid #242b38;background:#171b23}`,
`.uis-top{position:relative;min-height:50px;flex:0 0 auto;display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;padding:7px 12px;border-bottom:1px solid #242b38;background:#171b23}`)
c=c.replace(`.uis-top>.uis-pills{flex:0 1 auto;min-width:0;overflow-x:auto;scrollbar-width:none;-ms-overflow-style:none}`,
`.uis-top>.uis-pills{order:10;flex:1 0 100%;min-width:0;overflow-x:auto;scrollbar-width:none;-ms-overflow-style:none}
.uis-top>.uis-spacer{display:none}`)
fs.writeFileSync(p,c,'utf8');console.log('topbar wraps')
