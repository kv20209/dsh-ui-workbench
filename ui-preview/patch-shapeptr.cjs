const fs=require('fs')
const p='C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n')
const anchor=`.uis-el[data-kind="shape"]`
if(!c.includes(anchor)){
  c=c.replace('.uis-canvas .uis-el:hover', '.uis-canvas .uis-el[data-kind="shape"] *{pointer-events:none}\n.uis-canvas .uis-el:hover')
  fs.writeFileSync(p,c,'utf8'); console.log('shape children pointer-events none')
} else { console.log('already') }
