import fs from 'node:fs'
const F = 'ui-preview/shot-v11p.mjs'
let s = fs.readFileSync(F, 'utf8')
if (s.includes('46-v11-preset-detail')) { console.log('already patched'); process.exit(0) }
const anchor = "console.log('saved 43-v11-preset-dashboard.png', await shot('43-v11-preset-dashboard.png'))"
if (!s.includes(anchor)) throw new Error('anchor missing')
const add = anchor + `

  // 详情页预设
  await evalJs(\`(function(){ var b=[].slice.call(document.querySelectorAll('.uis-pcard')).filter(function(x){return x.textContent.indexOf('详情页')>=0})[0]; if(b){b.click(); return true} return false })()\`)
  await sleep(700)
  console.log('detail add:', await evalJs(\`({ els: document.querySelectorAll('.uis-el').length, tabs: [].slice.call(document.querySelectorAll('.uis-pagetab')).map(function(x){return x.textContent}) })\`))
  console.log('saved 46-v11-preset-detail.png', await shot('46-v11-preset-detail.png'))`
s = s.replace(anchor, add)
fs.writeFileSync(F, s, 'utf8')
console.log('patched shot script for detail')
