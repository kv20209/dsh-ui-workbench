import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
let n = 0
const rep = (a, b) => {
  const c = s.split(a).length - 1
  if (c !== 1) throw new Error('anchor x' + c + ': ' + a.slice(0, 80))
  s = s.replace(a, b); n++
}

// addElement 识别 my: 前缀
rep(
  `      function addElement(spec) {
        var parts = String(spec).split(':')`,
  `      function addElement(spec) {
        if (String(spec).indexOf('my:') === 0) {
          try { addPreset(String(spec)) } catch (err) { tip('预设失败：' + (err && err.message ? err.message : err)) }
          return
        }
        var parts = String(spec).split(':')`,
)

// 自定义预设的显示名
rep(
  `        var isCustom = String(shape).indexOf('my:') === 0
        if (isCustom) {`,
  `        var isCustom = String(shape).indexOf('my:') === 0
        if (isCustom) {
          var myIt = findPreset(String(shape).slice(3))
          if (myIt) pname = myIt.name`,
)

fs.writeFileSync(F, s, 'utf8')
console.log('patched', n, 'edits; size', s.length)
