import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')

function extractFn(src, header) {
  const start = src.indexOf(header)
  if (start < 0) throw new Error('missing ' + header)
  const open = src.indexOf('{', start)
  let depth = 0
  for (let i = open; i < src.length; i++) {
    const c = src[i]
    if (c === '{') depth++
    else if (c === '}') {
      depth--
      if (depth === 0) return { start, end: i + 1, text: src.slice(start, i + 1) }
    }
  }
  throw new Error('unbalanced ' + header)
}

const a = extractFn(s, 'function saveAsCat(')
const b = extractFn(s, 'function putCat(')
console.log('saveAsCat len', a.text.length, 'putCat len', b.text.length)

// 删除（先删靠后不影响前面偏移）
const parts = [a, b].sort((x, y) => y.start - x.start)
for (const p of parts) s = s.slice(0, p.start) + s.slice(p.end)

// 插到组件内：bindSelection 之前
const anchor = 'function bindSelection() {'
const at = s.indexOf(anchor)
if (at < 0) throw new Error('anchor bindSelection missing')
const block = a.text + '\n\n      ' + b.text + '\n\n      '
s = s.slice(0, at) + block + s.slice(at)

fs.writeFileSync(F, s, 'utf8')
console.log('relocated; size', s.length)
