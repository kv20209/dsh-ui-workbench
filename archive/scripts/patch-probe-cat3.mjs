import fs from 'node:fs'
const F = 'ui-preview/probe-cat-save.mjs'
let s = fs.readFileSync(F, 'utf8')
const old = `await ev(\`(function(){document.dispatchEvent(new KeyboardEvent('keydown',{key:'g',code:'KeyG',ctrlKey:true,bubbles:true,cancelable:true}));return 1})()\`)
await sleep(700)`
const neu = `const rb = await ev(\`(function(){
  var bs=[...document.querySelectorAll('button')].filter(function(b){
    var t=(b.textContent||'').trim(); var r=b.getBoundingClientRect();
    return (t==='绑定成一个整体' || (t==='绑定' && r.left>1100)) && r.width>0;
  });
  if(!bs.length) return null; var r=bs[0].getBoundingClientRect();
  return {x:r.left+r.width/2,y:r.top+r.height/2,t:bs[0].textContent.trim()}
})()\`)
console.log('right bind btn', rb)
if (rb) { await click(rb.x, rb.y, false); await sleep(800) }`
if (!s.includes('right bind btn')) s = s.replace(old, neu)
if (!s.includes('right bind btn')) {
  // 若上一步没替换成功（已被改过），退回按文本查找
  s = s.replace(`const b = await ev(\`(function(){var bs=[...document.querySelectorAll('button')].filter(x=>x.textContent.trim()==='绑定'&&x.getBoundingClientRect().width>0);var r=bs[0].getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()\`)
await click(b.x, b.y, false)
await sleep(700)`, neu)
}
fs.writeFileSync(F, s, 'utf8')
console.log('patched right-bind', s.includes('right bind btn'))
