import fs from 'node:fs'
const F = 'CHANGELOG.md'
let s = fs.readFileSync(F, 'utf8')
const lines = [
  '',
  '## v0.11.0 追加（文字换行）',
  '- 文字元素支持多行：画布双击进入编辑后 Enter 换行、Ctrl/Cmd+Enter 或点空白提交、Esc 取消；右栏「内容」改为多行输入框。',
  '- 文字样式 white-space 由 nowrap 改为 pre-wrap（word-break: break-word），长句与多行都会折行。',
  '- 提交时按内容高度自动加高元素（scrollHeight+8），不再被固定高度裁掉；导出页同样折行。',
  '',
]
if (!s.includes('文字换行')) s = s.replace(/\s*$/, '\n') + lines.join('\n')
fs.writeFileSync(F, s, 'utf8')
console.log('changelog', fs.statSync(F).size)
