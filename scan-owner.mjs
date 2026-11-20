import fs from 'node:fs'
const s = fs.readFileSync('plugin/client.js', 'utf8')
const targets = {
  catPanel: s.indexOf('function catPanelHtml'),
  saveAsCat: s.indexOf('function saveAsCat'),
  putCat: s.indexOf('function putCat'),
  docRef: s.indexOf('var docRef'),
  askText: s.indexOf('function askText'),
  bindSel: s.indexOf('function bindSelection'),
}
const name = (i) => {
  const m = /function\s+([A-Za-z0-9_$]+)\s*\(/g
  let last = null
  let r
  while ((r = m.exec(s)) && r.index < i) last = { n: r[1], at: r.index }
  return last
}
for (const k of Object.keys(targets)) {
  const t = targets[k]
  console.log(k, t, 'nearest fn before:', name(t))
}
