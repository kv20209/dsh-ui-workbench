const fs=require('fs')
let c=fs.readFileSync('client.js','utf8').replace(/\r\n/g,'\n')
c=c.replace(`.uis.is-compact .uis-left{width:214px;flex:0 0 214px}`,
`.uis.is-compact .uis-left{min-width:180px}`)
c=c.replace(`.uis.is-compact .uis-right{width:270px;flex:0 0 270px}`,
`.uis.is-compact .uis-right{min-width:230px}`)
fs.writeFileSync('client.js',c,'utf8')
const j=fs.readFileSync('package.json','utf8').replace('"version": "1.1.1"','"version": "1.1.2"');fs.writeFileSync('package.json',j,'utf8')
console.log(c.includes('.uis.is-compact .uis-left{min-width:180px}')?'compact fixed':'MISS')
