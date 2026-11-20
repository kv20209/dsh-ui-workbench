import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
let n = 0
const rep = (a, b) => {
  const c = s.split(a).length - 1
  if (c !== 1) throw new Error('anchor x' + c + ': ' + a.slice(0, 60))
  s = s.replace(a, b); n++
}
rep(
  `function presetEls(key, canvasW) {
    var W = canvasW || 900
    var H = docRef.current.h`,
  `function presetEls(key, canvasW, canvasH) {
    var W = canvasW || 900
    var H = canvasH || 640`,
)
rep(`var built = presetEls(shape, docRef.current.w)`, `var built = presetEls(shape, docRef.current.w, docRef.current.h)`)
fs.writeFileSync(F, s, 'utf8')
console.log('patched', n, 'edits; size', s.length)
