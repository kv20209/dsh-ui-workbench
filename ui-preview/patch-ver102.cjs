const fs=require('fs')
const p='C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/package.json'
let j=fs.readFileSync(p,'utf8').replace('"version": "1.0.1"','"version": "1.0.2"'); fs.writeFileSync(p,j,'utf8'); console.log('1.0.2')
