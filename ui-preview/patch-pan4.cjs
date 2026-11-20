const fs=require('fs')
let p='plugin/client.js'
let c=fs.readFileSync(p,'utf8')
if(!c.includes('.uis-canvasbox{')){
  c=c.replace('.uis-canvaswrap.space-pan{',`.uis-canvasbox{will-change:transform}
.uis-canvaswrap.space-pan{`)
  fs.writeFileSync(p,c,'utf8'); console.log('css added')
} else console.log('css exists')
