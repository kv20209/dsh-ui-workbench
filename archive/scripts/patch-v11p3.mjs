import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
let n = 0
const rep = (a, b) => {
  const c = s.split(a).length - 1
  if (c !== 1) throw new Error('anchor x' + c + ': ' + a.slice(0, 60))
  s = s.replace(a, b); n++
}

// presetEls 不再依赖组件内的 docRef，改为可选参数（默认 900 宽）
rep(
  `function presetEls(key) {
    var W = docRef.current.w`,
  `function presetEls(key, canvasW) {
    var W = canvasW || 900`,
)

// 调用方传入当前画布宽度
rep(`var built = presetEls(shape)`, `var built = presetEls(shape, docRef.current.w)`)

fs.writeFileSync(F, s, 'utf8')
console.log('patched', n, 'edits; size', s.length)
