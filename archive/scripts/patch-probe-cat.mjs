import fs from 'node:fs'
const F = 'ui-preview/probe-cat-save.mjs'
let s = fs.readFileSync(F, 'utf8')
const anchor = `await ev(\`(function(){var b=document.querySelector('[data-cat-act="save"]');if(b)b.click();return 1})()\`)
await sleep(600)
console.log('ask wrap', await ev(\`!!document.querySelector('.uis-ask-wrap')\`), 'tip', await ev(\`(document.querySelector('.uis-tip, .uis-toast')||{textContent:''}).textContent\`))`
const neu = `const saveRect = await ev(\`(function(){var b=document.querySelector('[data-cat-act="save"]');if(!b)return null;var r=b.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height,vis:r.bottom>0&&r.top<1000}})()\`)
console.log('save rect', saveRect)
await ev(\`(function(){var b=document.querySelector('[data-cat-act="save"]');if(b)b.click();return 1})()\`)
await sleep(600)
console.log('after js click wrap', await ev(\`!!document.querySelector('.uis-ask-wrap')\`))
if (saveRect) { await click(saveRect.x, saveRect.y, false); await sleep(600) }
console.log('after cdp click wrap', await ev(\`!!document.querySelector('.uis-ask-wrap')\`), 'tip', await ev(\`(document.querySelector('.uis-tip, .uis-toast')||{textContent:''}).textContent\`))`
if (!s.includes('save rect')) s = s.replace(anchor, neu)
fs.writeFileSync(F, s, 'utf8')
console.log('patched probe')
