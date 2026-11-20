import fs from 'node:fs'
const F = 'ui-preview/probe-cat-save.mjs'
let s = fs.readFileSync(F, 'utf8')
const block = `// 右栏绑定按钮
const b = await ev(\`(function(){var bs=[...document.querySelectorAll('button')].filter(x=>x.textContent.trim()==='绑定'&&x.getBoundingClientRect().width>0);var r=bs[0].getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()\`)
await click(b.x, b.y, false)
await sleep(700)`
const neu = `// 用键盘 Ctrl+G 绑定（源码兼容 ctrl/meta + g）
await ev(\`(function(){document.dispatchEvent(new KeyboardEvent('keydown',{key:'g',code:'KeyG',ctrlKey:true,bubbles:true,cancelable:true}));return 1})()\`)
await sleep(700)`
if (!s.includes('Ctrl+G')) s = s.replace(block, neu)
if (!s.includes('Ctrl+G')) {
  // 兼容已打过补丁的版本：替换 js click 部分逻辑不变
}
fs.writeFileSync(F, s, 'utf8')
console.log('patched ctrl+g', s.includes('Ctrl+G'))
