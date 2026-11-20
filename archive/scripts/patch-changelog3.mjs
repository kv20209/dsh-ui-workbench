import fs from 'node:fs'
const F = 'CHANGELOG.md'
let s = fs.readFileSync(F, 'utf8')
const lines = [
  '',
  '## v0.11.0 追加（导出弹窗可点开）',
  '- 导出 HTML 的弹窗画布补上 data-modal 标记，openModal 同时兼容 data-page 兜底：导出页里点「打开弹窗」按钮能真正弹出。',
  '- 导出页默认展示第一个普通页（此前若正在编辑弹窗，导出后会白屏）。',
  '- 导出弹层改为屏幕居中、遮罩覆盖整屏，Esc / 点遮罩关闭。',
  '- 导出清单 JSON 的 pages 增加 modal 字段，便于外部区分页面与弹窗。',
  '',
]
if (!s.includes('导出弹窗可点开')) s = s.replace(/\s*$/, '\n') + lines.join('\n')
fs.writeFileSync(F, s, 'utf8')
console.log('changelog', fs.statSync(F).size)
