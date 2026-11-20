import fs from 'node:fs'
const F = 'ui-preview/test-tabs.mjs'
let s = fs.readFileSync(F, 'utf8')

const a = `// 先造 10 个新页面`
const pre = `const m0 = await ev(\`(function(){var t=document.querySelector('.uis-ptrack');return {has:!!t, on:t?t.className.indexOf('on')>=0:false, tabs:document.querySelectorAll('.uis-pagetab').length}})\`)
console.log('few tabs', m0)

// 先造 10 个新页面`
if (!s.includes('few tabs')) s = s.replace(a, pre)

const b = `const m = await ev(` + '`'
const measure = `const m = await ev(\`(function(){
  var t=document.querySelector('.uis-ptrack'); var th=document.querySelector('.uis-pthumb');
  return { trackOn: t? t.className.indexOf('on')>=0 : false, thumbW: th? Math.round(th.getBoundingClientRect().width):0 }
})()\`)
console.log('track', measure)

const m = await ev(\``
if (!s.includes("track', measure")) s = s.replace(b, measure)

fs.writeFileSync(F, s, 'utf8')
console.log('ok', s.includes('track', measure'))
