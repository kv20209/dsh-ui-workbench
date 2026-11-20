import fs from 'node:fs'
const f = 'ui-preview/test-clicks3.mjs'
let s = fs.readFileSync(f, 'utf8')
function rep(a, b) {
  if (s.split(a).length - 1 !== 1) throw new Error('anchor: ' + a.slice(0, 40))
  s = s.replace(a, b)
}
rep("await sleep(900)\nconsole.log('link:'", "await sleep(1800)\nconsole.log('badge:', await js(`(function(){var b=document.querySelector('.uis-lbdg.n');return b?b.textContent:'none'})()`))\nconsole.log('link:'")
rep(`filter(function(x){return x.textContent.trim()==='导出'})`, `filter(function(x){return x.textContent.trim()==='开始导出'})`)
fs.writeFileSync(f, s, 'utf8')
console.log('patched2')
