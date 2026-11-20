const fs=require('fs')
const p='C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n')
c=c.replace(`h('em', null, item[1] + ' × ' + item[2])`,`h('em', null, item[0] + ' ' + item[1] + ' × ' + item[2])`)
fs.writeFileSync(p,c,'utf8')
const pk='C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/package.json'
let j=fs.readFileSync(pk,'utf8').replace('"version": "1.0.0"','"version": "1.0.1"'); fs.writeFileSync(pk,j,'utf8')
console.log('pills labels + version 1.0.1')
