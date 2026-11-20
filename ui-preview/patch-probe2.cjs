const fs=require('fs')
const p='C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/ui-preview/probe-dragfix.mjs'
let c=fs.readFileSync(p,'utf8')
c=c.replace(`  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: sx, y: sy, button: 'left', buttons: 1, clickCount: 1 })`,
`  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: sx, y: sy, button: 'left', buttons: 1, clickCount: 1 })
  await sleep(120)
  console.log('afterPress', JSON.stringify(await ev("(function(){return {sel:!!document.querySelector('.uis-canvas .uis-el.is-sel'), box:!!document.querySelector('.uis-selbox'), at:(function(){var n=document.elementFromPoint("+sx+","+sy+");if(!n)return 'none';return n.className+'/'+n.tagName})()}})()")))`)
fs.writeFileSync(p,c,'utf8'); console.log('patched2')
