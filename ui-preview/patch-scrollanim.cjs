const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/ui-preview/test-release2.mjs'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const inject = `await ev("(function(){var s=Array.from(document.querySelectorAll('.uis-sect')).filter(function(n){var h=n.querySelector('h4'); return h&&h.textContent.indexOf('动效')===0})[0]; if(s) s.scrollIntoView({block:'center'}); return 1})()"); await sleep(500)
`
if (!c.includes("scrollIntoView({block:'center'})")) {
  c = c.replace("const tg = await rectOf(", inject + "const tg = await rectOf(")
  fs.writeFileSync(p, c, 'utf8')
  console.log('patched scroll')
} else {
  console.log('already patched')
}
