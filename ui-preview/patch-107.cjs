const fs=require('fs')
let j=fs.readFileSync('package.json','utf8').replace('"version": "1.0.6"','"version": "1.0.7"');fs.writeFileSync('package.json',j,'utf8')
let c=fs.readFileSync('client.js','utf8').replace('dsh-ui-studio 1.0.6','dsh-ui-studio 1.0.7');fs.writeFileSync('client.js',c,'utf8')
console.log('1.0.7')
