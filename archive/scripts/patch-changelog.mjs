import fs from 'node:fs'
const F = 'CHANGELOG.md'
let s = fs.readFileSync(F, 'utf8')
const add = `
## v0.11.0 追加（预设补全）
- 预设新增「详情页」：订单详情版式（标题/返回、封面图、客户·时间·金额、备注、处理记录、商品明细表格、底部「打印订单 / 标记已发货」），共 14 个元素。
- 页面类预设改为「新开一页再放入」：点卡片自动新建同名页面（900×640），不再叠加到当前页把已有元素盖住；弹窗类预设仍放进当前弹窗画布。
- 弹窗横幅改为单行显示（「弹窗「弹窗 1」 返回页面」），不再挤压页面页签。
`
if (!s.includes('预设补全')) s = s.replace(/\s*$/, '\n') + add
fs.writeFileSync(F, s, 'utf8')
console.log('changelog updated', fs.statSync(F).size)
