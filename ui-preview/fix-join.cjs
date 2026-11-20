const fs=require('fs')
const p='C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/index.js'
let c=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n')
const bad="    ].join('\n')"
c=c.replace("    ].join('\n')","    ].join(String.fromCharCode(10))")
// 上面的替换针对 JS 里的换行写法；若仍是字面 \n 形式也一并处理
c=c.replace("].join('\\n')","].join(String.fromCharCode(10))")
fs.writeFileSync(p,c,'utf8')
console.log('fixed join')
