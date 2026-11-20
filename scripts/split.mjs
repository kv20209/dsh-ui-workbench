#!/usr/bin/env node
/**
 * 一次性：按顶层语句边界把 plugin/client.js 切成 src/*.js（每片 ≤ ~450 行），
 * 用每个片段的首个顶层定义命名，并生成 src/README.md。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const text = fs.readFileSync(path.join(root, 'plugin', 'client.js'), 'utf8')
const lines = text.split('\n')
const dir = path.join(root, 'src')

const isBoundary = (line) => /^ {4}(function\s|var\s|const\s|let\s|return\s)/.test(line)
const MIN = 120
const cuts = [0]
let last = 0
for (let i = 1; i < lines.length; i++) {
  if (i - last < MIN || !isBoundary(lines[i])) continue
  cuts.push(i)
  last = i
}
cuts.push(lines.length)

fs.mkdirSync(dir, { recursive: true })
for (const f of fs.readdirSync(dir)) if (f.endsWith('.js')) fs.unlinkSync(path.join(dir, f))

const chunks = []
for (let i = 0; i < cuts.length - 1; i++) chunks.push(lines.slice(cuts[i], cuts[i + 1]).join('\n'))

const rows = []
chunks.forEach((chunk, idx) => {
  const defs = [...chunk.matchAll(/^ {4}(?:function\s+([A-Za-z0-9_$]+)|var\s+([A-Za-z0-9_$]+)|const\s+([A-Za-z0-9_$]+))/gm)].map(
    (m) => m[1] || m[2] || m[3],
  )
  const name = String(idx + 1).padStart(2, '0') + '-' + (defs[0] || 'part') + '.js'
  fs.writeFileSync(path.join(dir, name), chunk, 'utf8')
  rows.push({ name, lines: chunk.split('\n').length, defs })
})

let md = '# src/（client.js 源码）\n\n'
md += 'DSH 只加载一个 `plugin/client.js`，所以这里存源码片段：`scripts/build.mjs` 按文件名顺序拼接成 `plugin/client.js`。\n\n'
md += '```\nnode scripts/build.mjs          # 拼接生成 plugin/client.js\nnode scripts/build.mjs --check  # 只校验 src/ 与 client.js 是否一致\nnode scripts/verify.mjs         # 静态 + 可选 --live 验收\n```\n\n'
md += '| 文件 | 行数 | 顶端定义（前 8 个） |\n| --- | --- | --- |\n'
for (const r of rows) md += `| ${r.name} | ${r.lines} | ${r.defs.slice(0, 8).join(', ') || '—'}${r.defs.length > 8 ? ' …' : ''} |\n`
fs.writeFileSync(path.join(dir, 'README.md'), md, 'utf8')
console.log(`切分 ${rows.length} 个片段，最大 ${Math.max(...rows.map((r) => r.lines))} 行`)
