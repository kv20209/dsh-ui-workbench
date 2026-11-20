// 静态体检：找出“界面上有、但代码里没有处理分支”的点击项（点它没反应的嫌疑）。
import fs from 'node:fs'
import path from 'node:path'

const HERE = import.meta.dirname
const FILE = path.join(HERE, '..', 'plugin', 'client.js')
const src = fs.readFileSync(FILE, 'utf8')

// 1) HTML 字符串里的 data-* 属性值
const attrVals = new Map() // attr -> Set(values)
for (const m of src.matchAll(/data-([a-z][a-z0-9-]*)="([^"]*)"/g)) {
  const [_, name, val] = m
  if (!attrVals.has(name)) attrVals.set(name, new Set())
  if (!val.includes("'")) attrVals.get(name).add(val)
}

// 2) 代码里对这些属性的读取
const readers = ['data-add', 'data-align', 'data-anim', 'data-fav', 'data-cat', 'data-cust', 'data-custdel',
  'data-newanim', 'data-impanim', 'data-expanim', 'data-animq', 'data-lay-el', 'data-lay-act', 'data-lay-ren',
  'data-lay-page', 'data-p2', 'data-anim-more', 'data-tab', 'data-view', 'data-act']

const report = []
for (const [name, vals] of attrVals.entries()) {
  const attr = 'data-' + name
  const used = readers.includes(attr) || src.includes(`'${attr}'`) || src.includes(`getAttribute('${attr}')`)
  report.push({ attr, values: Array.from(vals).slice(0, 12), referenced: used })
}

// 3) 每个 data-* 值是否有对应分支：抓 handler 里比较的字面量
function hasBranch(attr, val) {
  const v = val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const re = new RegExp(`(===|==|case\\s+|indexOf\\()\\s*'${v}'`)
  return re.test(src)
}

const dead = []
for (const [name, vals] of attrVals.entries()) {
  for (const v of vals) {
    if (!v) continue
    if (v.includes('${') || v.includes('+')) continue
    if (!hasBranch(name, v)) dead.push(`data-${name}="${v}"`)
  }
}

// 4) JSX 里的 uis-btn / uis-pill 无 onClick 且无 data-*
const btnRe = /className:\s*'([^']*uis-(?:btn|pill)[^']*)'([\s\S]{0,320}?)\}/g
const noHandler = []
for (const m of src.matchAll(btnRe)) {
  const body = m[2]
  if (!/onClick|onPointerDown|data-/.test(body)) {
    const txt = (body.match(/children:\s*'([^']{0,20})'/) || [])[1] || (body.match(/text:\s*'([^']{0,20})'/) || [])[1] || '?'
    noHandler.push({ cls: m[1], text: txt })
  }
}

console.log('=== 属性清单（data-*）===')
report.forEach((r) => console.log(`${r.referenced ? 'ok  ' : 'MISS'} ${r.attr}: ${r.values.join(' | ')}`))
console.log('\n=== 有值但找不到分支（点了可能没反应）===')
console.log(dead.length ? dead.join('\n') : '（无）')
console.log('\n=== 按钮无 onClick/data-* ===')
console.log(noHandler.length ? JSON.stringify(noHandler, null, 1) : '（无）')
