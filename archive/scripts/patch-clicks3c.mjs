import fs from 'node:fs'
const f = 'ui-preview/test-clicks3.mjs'
let s = fs.readFileSync(f, 'utf8')
function rep(a, b) {
  if (s.split(a).length - 1 !== 1) throw new Error('anchor: ' + a.slice(0, 50))
  s = s.replace(a, b)
}

// 1) 在 p2 上放一个文字元素并写内容，作为跳转后的可见标记
rep(
  `const pages = await js("(function(){var d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}');return (d.pages||[]).map(function(p){return {id:p.id,name:p.name,n:(p.els||[]).length}})})()")`,
  `console.log('add text:', await clickExact('文字'))
await sleep(1200)
const p2el = await js("(function(){var d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}');var p=(d.pages||[]).filter(function(x){return (x.els||[]).length>0})[0];return null})()")
const pages = await js("(function(){var d=JSON.parse(localStorage.getItem('dsh-ui-studio:doc:v1')||'{}');return (d.pages||[]).map(function(p){return {id:p.id,name:p.name,n:(p.els||[]).length}})})()")`,
)

// 2) 截图前把「点击跳转」滚进视口
rep(
  `await shot('60-v11-nclick-rule.png')`,
  `await js("(function(){var n=[].slice.call(document.querySelectorAll('.uis-note')).filter(function(x){return x.textContent.indexOf('点击跳转')>=0})[0];if(n)n.scrollIntoView({block:'center'})})()")
await sleep(600)
await shot('60-v11-nclick-rule.png')`,
)

fs.writeFileSync(f, s, 'utf8')
console.log('patched3')
