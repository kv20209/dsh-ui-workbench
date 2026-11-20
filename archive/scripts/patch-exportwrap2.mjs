import fs from 'node:fs'
const F = 'ui-preview/test-export-wrap.mjs'
let s = fs.readFileSync(F, 'utf8')
const anchor = "await sleep(3500)"
if (!s.includes("btns:")) {
  s = s.replace(
    anchor,
    `await sleep(1200)
const btns = await evalJs(\`(function(){return [...document.querySelectorAll('.uis-btn,.uis-dlg button')].map(function(b){return b.textContent.trim()}).slice(0,20)})()\`)
console.log('btns:', JSON.stringify(btns))
const dlgBtn = await evalJs(\`(function(){var b=[...document.querySelectorAll('.uis-btn,.uis-dlg button')].find(function(x){return x.textContent.trim()==='导出'||x.textContent.trim()==='开始导出'||x.textContent.trim()==='确定'});if(!b)return 'no';b.click();return b.textContent.trim()})()\`)
console.log('dlg confirm:', dlgBtn)
await sleep(3500)`
  )
  fs.writeFileSync(F, s, 'utf8')
}
console.log('confirm patched')
