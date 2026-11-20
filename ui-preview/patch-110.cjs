const fs=require('fs')
let c=fs.readFileSync('client.js','utf8')
if(!c.includes('.uis .uis-left{flex:0 0 auto')){
  c=c.replace('var CSS = `','var CSS = `\n.uis .uis-left{flex:0 0 auto;width:240px;min-width:200px}\n.uis .uis-right{flex:0 0 auto;width:300px;min-width:260px}\n')
}
fs.writeFileSync('client.js',c,'utf8')
const j=fs.readFileSync('package.json','utf8').replace('"version": "1.0.9"','"version": "1.0.10"');fs.writeFileSync('package.json',j,'utf8')
console.log(c.includes('flex:0 0 auto;width:240px')?'ok':'MISS')
