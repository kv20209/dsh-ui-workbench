import fs from 'node:fs'
const F = 'ui-preview/shot-v11p.mjs'
let s = fs.readFileSync(F, 'utf8')
if (s.includes('46-v11-preset-detail')) { console.log('already patched'); process.exit(0) }
const anchor = "await shot('43-v11-preset-dashboard.png', 1000)"
if (!s.includes(anchor)) throw new Error('anchor missing')
const add = anchor + `

// 详情页预设
await evalJs(\`(() => {
  const c = [...document.querySelectorAll('.uis-pcard')].find(x => (x.querySelector('b')||{}).textContent === '详情页')
  if (!c) return 'no-card'
  c.click()
  return 'ok'
})()\`)
await new Promise(r => setTimeout(r, 800))
console.log('detail add:', await evalJs(\`({
  els: document.querySelectorAll('.uis-el').length,
  tabs: [...document.querySelectorAll('.uis-pagetab')].map(x => x.textContent)
})\`))
await shot('46-v11-preset-detail.png', 1000)`
s = s.replace(anchor, add)
fs.writeFileSync(F, s, 'utf8')
console.log('patched detail capture')
