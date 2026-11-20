import fs from 'node:fs'
const F = 'CHANGELOG.md'
let s = fs.readFileSync(F, 'utf8')
const lines = [
  '',
  '## v0.11.0 追加（我的类目 / CR-04）',
  '- 「组件」页签底部新增「我的类目」：Shift 多选 → 「绑定成一个整体」→ 点「＋ 存下选中的整体」并命名，即把整组存进类目；之后在任意页面点该卡片「放入画布 →」即可整组复用（自动新 id，可继续拖动/编辑）。',
  '- 类目卡显示「N 个零件 · W×H」；数据随项目文档保存（doc.cats），切页/刷新不丢。',
  '- 解绑：选中整体后右键菜单「解绑（拆回单个）」、快捷键 Ctrl+Shift+G，或图层行操作里的「解绑」。',
  '- 修复：saveAsCat/putCat 原先定义在模块作用域，点击时报 `ReferenceError: docRef is not defined`；已移入组件作用域（与 bindSelection 同层）。',
  '',
]
if (!s.includes('我的类目')) s = s.replace(/\s*$/, '\n') + lines.join('\n')
fs.writeFileSync(F, s, 'utf8')
console.log('changelog', fs.statSync(F).size)
