import fs from 'node:fs'
const f = 'ui-preview/test-group.mjs'
let s = fs.readFileSync(f, 'utf8')
const a = "await clickExact('UI 工作台')"
if (s.split(a).length - 1 !== 2) throw new Error('anchor count ' + (s.split(a).length - 1))
s = s.split(a).join("await ev(\"document.querySelectorAll('button').forEach(function(b){if(b.textContent.trim()==='UI 工作台')b.click()})\")")
// 打开面板后打印画布元素 id，便于定位
s = s.replace("await clickCenter('[data-el=\"g-test1\"]')",
  "console.log('canvas ids:', await ev(\"(function(){return [].slice.call(document.querySelectorAll('.uis-el')).map(function(e){return e.getAttribute('data-el')})})()\"))\nawait clickCenter('[data-el=\"g-test1\"]')")
fs.writeFileSync(f, s, 'utf8')
console.log('patched2')
