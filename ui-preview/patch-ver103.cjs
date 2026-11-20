const fs=require('fs')
let j=fs.readFileSync('package.json','utf8').replace('"version": "1.0.2"','"version": "1.0.3"');fs.writeFileSync('package.json',j,'utf8')
let c=fs.readFileSync('client.js','utf8').replace('dsh-ui-studio 1.0.2','dsh-ui-studio 1.0.3');fs.writeFileSync('client.js',c,'utf8')
console.log('1.0.3')
