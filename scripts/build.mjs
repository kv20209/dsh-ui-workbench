#!/usr/bin/env node
/**
 * 构建 plugin/client.js：按文件名顺序拼接 src/*.js。
 *
 * 为什么自己拼：DSH 按包入口只加载一个 client.js，不能多文件；
 * 所以 src/ 是源码，client.js 是产物（等同 bundle）。
 *
 * 用法：node scripts/build.mjs [--check]
 *   --check  只校验拼接结果与现有 client.js 是否一致，不写文件
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const srcDir = path.join(root, 'src')
const out = path.join(root, 'plugin', 'client.js')
const check = process.argv.includes('--check')

const parts = fs
  .readdirSync(srcDir)
  .filter((f) => f.endsWith('.js'))
  .sort()

if (!parts.length) {
  console.error('src/ 下没有片段')
  process.exit(1)
}

const text = parts.map((f) => fs.readFileSync(path.join(srcDir, f), 'utf8')).join('\n')

if (check) {
  const cur = fs.readFileSync(out, 'utf8')
  if (cur === text) {
    console.log(`OK  client.js 与 src/ 一致（${parts.length} 个片段，${text.split('\n').length} 行）`)
    process.exit(0)
  }
  console.error('FAIL  client.js 与 src/ 不一致，请运行 node scripts/build.mjs')
  process.exit(1)
}

fs.writeFileSync(out, text, 'utf8')
console.log(`已生成 plugin/client.js：${parts.length} 个片段，${text.split('\n').length} 行，${(text.length / 1024).toFixed(1)} KB`)
