const fs=require('fs')
const p='C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/ui-preview/probe-dragfix.mjs'
let c=fs.readFileSync(p,'utf8')
c=c.replace(`// 记录容器位置
const host = await ev("(function(){var c=document.querySelector('.uis-canvas > .uis-el[data-kind=\\"container\\"]'); if(!c) return null; var r=c.getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}})()")`,
`// 先加一个容器，再记位置
await ev("(function(){var n=document.querySelector('[data-add=\\"container\\"]'); if(n) n.click(); return !!n})()")
await sleep(600)
const host = await ev("(function(){var els=Array.from(document.querySelectorAll('.uis-canvas > .uis-el')); var c=els.filter(function(e){return e.getAttribute('data-kind')==='container'}).pop(); if(!c) return null; var r=c.getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}})()")`)
fs.writeFileSync(p,c,'utf8'); console.log('patched')
