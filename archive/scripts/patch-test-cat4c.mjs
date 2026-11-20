import fs from 'node:fs'
const F = 'ui-preview/test-cat4.mjs'
let s = fs.readFileSync(F, 'utf8')
const anchor = `console.log('save bt', saveBt)`
const inject = `// 选中刚建的整体（图层里是 [data-lay-grp] 行），再点保存
const gRow = await ev(\`(function(){
  var g=[...document.querySelectorAll('[data-lay-grp]')].map(function(e){var r=e.getBoundingClientRect();return {id:e.getAttribute('data-lay-grp'),x:r.left+80,y:r.top+r.height/2,t:(e.textContent||'').trim().slice(0,12)}}).filter(function(x){return x.y>0});
  return g[0]||null
})()\`)
console.log('group row', gRow)
if (gRow) { await click(gRow.x, gRow.y); await sleep(400) }

console.log('save bt', saveBt)`
if (!s.includes('group row')) s = s.replace(anchor, inject)
fs.writeFileSync(F, s, 'utf8')
console.log('patched select-group')
