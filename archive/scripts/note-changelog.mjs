import fs from 'node:fs'
const F = 'CHANGELOG.md'
let s = fs.readFileSync(F, 'utf8')
if (s.includes('弹窗（画布覆盖层）')) { console.log('already noted'); process.exit(0) }
const add = `

## v0.11.0 追加（预设 + 弹窗）
- 预设按「页面 / 弹窗」两组分类展示，9 张卡（数据看板、登录页、列表页、设置页、表单页、个人中心、确认弹窗、表单弹窗、提示弹窗），每张都填了真实元素（原来只有登录页是真实的）。
- 弹窗（画布覆盖层）：顶栏「＋ 新建弹窗」→ 进入弹窗编辑（顶部横幅可返回）；弹窗不进页面页签；弹窗元素进图层树。
- 元素「点击行为」新增「打开弹窗」，可选目标弹窗；导出时弹窗写成 display:none 的 section，点击后按覆盖层弹出，Esc / 点遮罩关闭。
- 修复：预设点击报 docRef is not defined（presetEls 改为接收画布宽高）。
`
s = s.replace(/\s*$/, '\n') + add
fs.writeFileSync(F, s, 'utf8')
console.log('changelog updated')
