import fs from 'node:fs'
const F = 'ui-preview/test-wrap.mjs'
let s = fs.readFileSync(F, 'utf8')
const start = s.indexOf('// 点画布空白提交')
const end = s.indexOf('const result = await evalJs(')
if (start < 0 || end < 0) throw new Error('anchors missing')
const mid = `// 用 blur 提交（点击空白在缩放画布上不稳定）
await evalJs(\`(function(){var t=document.querySelector('.uis-edit');if(t){t.blur();return 'ok'}return 'no'})()\`)
await sleep(1200)

`
s = s.slice(0, start) + mid + s.slice(end)
fs.writeFileSync(F, s, 'utf8')
console.log('probe blur patched')
