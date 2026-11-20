import fs from 'node:fs'
const F = 'ui-preview/test-export-modal3.mjs'
let s = fs.readFileSync(F, 'utf8')
const rep = (a, b) => {
  const c = s.split(a).length - 1
  if (c !== 1) throw new Error('anchor x' + c + ': ' + a.slice(0, 70))
  s = s.replace(a, b)
}
rep(`await clickText('a', '预设')`, `await js(\`(function(){var t=[...document.querySelectorAll('*')].find(function(x){return x.children.length===0&&x.textContent.trim()==='预设'});if(t)t.click();return !!t})()\`)`)
rep(`console.log('back:', await clickText('button, .uis-btn', '返回页面'))`, `console.log('back:', await clickText('span.back', '返回页面'))`)
rep(`console.log('seg:', await clickText('.uis-sect button', '打开弹窗'))`, `console.log('seg:', await clickText('button', '打开弹窗'))`)
fs.writeFileSync(F, s, 'utf8')
console.log('script patched')
