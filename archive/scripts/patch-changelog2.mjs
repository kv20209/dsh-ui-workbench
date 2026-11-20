import fs from 'node:fs'
const F = 'CHANGELOG.md'
let s = fs.readFileSync(F, 'utf8')
const lines = [
  '',
  '## v0.11.0 追加（自定义预设）',
  '- 预设页签顶部新增「＋ 把当前画布存为预设」：把当前页所有元素（含位置/样式/文字）存成一张「我的预设」卡，尺寸与元素数一并记录。',
  '- 「我的预设」分组：卡片可「放入当前画布」（整批元素带新 id 放入，可继续拖改）、「改名」、「覆盖」（用当前画布内容替换该预设）、「删除」（二次确认）。',
  '- 预设随项目文档一起保存（切页面、刷新都不丢）；内置 10 张预设不受影响。',
  '- 修复：自定义预设点击后只放入 1 个元素（addElement 未识别 my: 前缀，落到默认矩形）。',
  '',
]
if (!s.includes('自定义预设')) s = s.replace(/\s*$/, '\n') + lines.join('\n')
fs.writeFileSync(F, s, 'utf8')
console.log('changelog updated', fs.statSync(F).size)
