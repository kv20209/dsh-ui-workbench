import fs from 'node:fs'
const s = fs.readFileSync('plugin/client.js', 'utf8')
const pos = (needle) => s.indexOf(needle)
const compStart = pos('function UiStudio(')
console.log('compStart', compStart)
// count braces from compStart to find end
let depth = 0
let end = -1
for (let i = s.indexOf('{', compStart); i < s.length; i++) {
  const c = s[i]
  if (c === '{') depth++
  else if (c === '}') { depth--; if (depth === 0) { end = i; break } }
}
console.log('compEnd', end)
for (const n of ['var docRef', 'function catPanelHtml', 'function saveAsCat', 'function putCat', 'function saveAsPreset', 'function findPreset']) {
  const p = pos(n)
  console.log(n, p, p > compStart && p < end ? 'INSIDE' : 'OUTSIDE')
}
