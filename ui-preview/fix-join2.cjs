const fs=require('fs')
const p='C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/index.js'
let c=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n')
// 把被模板字符串吃掉换行的地方补回来：text: sys + '<真实换行>'用户要求：' → 用 + '\n' 拼接
c=c.replace(/text: sys \+ '\n(\s*)用户要求：' \+ prompt/, "text: sys + String.fromCharCode(10) + '用户要求：' + prompt")
fs.writeFileSync(p,c,'utf8')
console.log('fixed prompt concat')
