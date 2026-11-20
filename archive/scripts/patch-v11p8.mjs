import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
let n = 0
const rep = (a, b) => {
  const c = s.split(a).length - 1
  if (c !== 1) throw new Error('anchor x' + c + ': ' + a.slice(0, 70))
  s = s.replace(a, b); n++
}

// 1) 预设清单加「详情页」
rep(
  `    ['profile', '个人中心', '头像 + 姓名徽标 + 三张信息卡 + 编辑按钮', '页面'],`,
  `    ['profile', '个人中心', '头像 + 姓名徽标 + 三张信息卡 + 编辑按钮', '页面'],
    ['detail', '详情页', '封面图 + 标题元信息 + 正文段落 + 底部操作', '页面'],`,
)

// 2) presetEls 加 detail 分支（插在 profile 分支之后、fallback 之前）
rep(
  `    if (key === 'profile') {`,
  `    if (key === 'detail') {
      return [
        mk('h2', { title: '订单详情', sub: '订单号 #20240318-0042' }, { x: 24, y: 20, w: 320, h: 26 }, {}, '标题'),
        mk('button', { text: '← 返回列表' }, { x: W - 130, y: 22, w: 106, h: 30 }, { bg: '#eef1f6', color: '#5b6779' }, '返回按钮'),
        mk('rect', { text: '封面图' }, { x: 24, y: 64, w: 300, h: 180 }, { bg: '#eef2fb', radius: 10 }, '封面图'),
        mk('text', { text: '客户：李四 · 138****2200' }, { x: 344, y: 66, w: 320, h: 22 }, { fs: 13, color: '#5b6779' }, '元信息-客户'),
        mk('text', { text: '下单时间：2024-03-18 14:22' }, { x: 344, y: 94, w: 320, h: 22 }, { fs: 13, color: '#5b6779' }, '元信息-时间'),
        mk('text', { text: '金额：¥ 1,280.00' }, { x: 344, y: 122, w: 320, h: 24 }, { fs: 15, fw: 700 }, '金额'),
        mk('text', { text: '备注' }, { x: 344, y: 158, w: 120, h: 20 }, { fs: 12, color: '#8d99ad' }, '备注标题'),
        mk('text', { text: '客户要求周末送达，提前电话联系。' }, { x: 344, y: 180, w: 420, h: 22 }, {}, '备注内容'),
        mk('divider', {}, { x: 24, y: 264, w: Math.max(320, W - 48), h: 2 }, {}, '分隔线'),
        mk('text', { text: '处理记录' }, { x: 24, y: 282, w: 160, h: 22 }, { fs: 13, fw: 600 }, '记录标题'),
        mk('text', { text: '03-18 14:22 下单成功 · 03-18 15:04 仓库已接单 · 03-19 09:10 已发货' }, { x: 24, y: 310, w: Math.max(320, W - 48), h: 22 }, { color: '#5b6779', fs: 12 }, '记录内容'),
        mk('table', { title: '商品明细' }, { x: 24, y: 344, w: Math.max(320, W - 48), h: 200 }, {}, '商品表格'),
        mk('button', { text: '打印订单' }, { x: 24, y: Math.max(560, H - 64), w: 120, h: 36 }, { bg: '#eef1f6', color: '#5b6779' }, '打印按钮'),
        mk('button', { text: '标记已发货' }, { x: 156, y: Math.max(560, H - 64), w: 132, h: 36 }, {}, '主按钮'),
      ]
    }
    if (key === 'profile') {`,
)

fs.writeFileSync(F, s, 'utf8')
console.log('patched', n, 'edits; size', s.length)
