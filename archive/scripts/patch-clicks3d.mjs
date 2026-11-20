import fs from 'node:fs'
const f = 'ui-preview/test-clicks3.mjs'
let s = fs.readFileSync(f, 'utf8')
const a = `await js("(function(){var n=[].slice.call(document.querySelectorAll('.uis-note')).filter(function(x){return x.textContent.indexOf('点击跳转')>=0})[0];if(n)n.scrollIntoView({block:'center'})})()")`
if (s.indexOf(a) < 0) throw new Error('anchor missing')
const b = `await js("(function(){var n=[].slice.call(document.querySelectorAll('*')).filter(function(x){return x.children.length===0&&x.textContent.indexOf('点击跳转')===0})[0];if(!n)return 'no-node';var p=n.parentElement;while(p&&p!==document.body){var st=getComputedStyle(p);if(p.scrollHeight>p.clientHeight+4&&/(auto|scroll)/.test(st.overflowY)){p.scrollTop=n.getBoundingClientRect().top-p.getBoundingClientRect().top+p.scrollTop-140;return 'scrolled:'+p.className+':'+Math.round(p.scrollTop)}p=p.parentElement}return 'no-scroller'})()")`
s = s.replace(a, b)
fs.writeFileSync(f, s, 'utf8')
console.log('patched4')
