const fs=require('fs')
const p='plugin/client.js'
let c=fs.readFileSync(p,'utf8')
if(!c.includes('.space-pan{')){
  c=c.replace('.uis-canvaswrap{overflow:auto}',`.uis-canvaswrap{overflow:auto}
.uis-canvaswrap.space-pan{cursor:grab}
.uis-canvaswrap.space-pan:active{cursor:grabbing}`)
  fs.writeFileSync(p,c,'utf8');console.log('cursor css')
} else console.log('css exists')
