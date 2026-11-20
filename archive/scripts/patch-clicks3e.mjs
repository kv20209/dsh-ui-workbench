import fs from 'node:fs'
const f = 'ui-preview/test-clicks3.mjs'
let s = fs.readFileSync(f, 'utf8')
const a = `await js("(function(){var n=[].slice.call(document.querySelectorAll('*')).filter(function(x){return x.children.length===0&&x.textContent.indexOf('点击跳转')===0})[0];if(!n)return 'no-node';var p=n.parentElement;while(p&&p!==document.body){var st=getComputedStyle(p);if(p.scrollHeight>p.clientHeight+4&&/(auto|scroll)/.test(st.overflowY)){p.scrollTop=n.getBoundingClientRect().top-p.getBoundingClientRect().top+p.scrollTop-140;return 'scrolled:'+p.className+':'+Math.round(p.scrollTop)}p=p.parentElement}return 'no-scroller'})()")`
if (s.indexOf(a) < 0) throw new Error('anchor missing')
const b = `await js("(function(){var hit='';[].slice.call(document.querySelectorAll('div')).forEach(function(p){if(p.getBoundingClientRect().left>1150&&p.scrollHeight>p.clientHeight+8){p.scrollTop=p.scrollHeight;hit+=(p.className||'')+'='+Math.round(p.scrollTop)+'; '}});return hit||'none'})()")`
s = s.replace(a, b)
fs.writeFileSync(f, s, 'utf8')
console.log('patched5')
