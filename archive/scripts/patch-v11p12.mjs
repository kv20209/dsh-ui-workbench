import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
let n = 0
const rep = (a, b) => {
  const c = s.split(a).length - 1
  if (c !== 1) throw new Error('anchor x' + c + ': ' + a.slice(0, 80))
  s = s.replace(a, b); n++
}

// 1) 扩充 PRESETS 列表（页面 + 弹窗）
const oldTail = `    ['m-toast', '提示弹窗', '圆点图标 + 一句提示', '弹窗'],
  ]`
const newTail = `    ['m-toast', '提示弹窗', '圆点图标 + 一句提示', '弹窗'],
    ['ecom', '商品列表页', '顶栏 + 筛选条 + 六个商品卡 + 分页', '页面'],
    ['pricing', '价格页', '三档价格卡 + 特性清单 + FAQ 提示', '页面'],
    ['article', '文章详情', '标题 + 作者行 + 封面 + 正文 + 评论框', '页面'],
    ['kanban', '看板页', '顶栏 + 三列看板 + 每列三张任务卡', '页面'],
    ['pay', '支付页', '金额 + 三种支付方式 + 确认按钮', '页面'],
    ['empty', '空状态页', '圆形图标 + 标题 + 说明 + 主按钮', '页面'],
    ['search', '搜索结果页', '搜索框 + 左筛选 + 结果列表', '页面'],
    ['m-pay', '支付弹窗', '标题 + 金额 + 取消/确认支付', '弹窗'],
    ['m-warn', '警告弹窗', '标题 + 风险说明 + 红色确认按钮', '弹窗'],
    ['m-success', '成功弹窗', '圆形对勾 + 标题 + 说明 + 完成按钮', '弹窗'],
  ]`
rep(oldTail, newTail)

// 2) 在 return（兜底）之前插入新预设的实现
const fallbackAnchor = `    return [
      mk('rect', {}, { x: 0, y: 0, w: W, h: 56 }, { bg: '#2f5fd0', fillMode: 'solid' }, '顶部栏'),`
const branches = `    if (key === 'ecom') {
      var cards = []
      var cw = 268
      var ch = 168
      var gx = 24
      var gy = 126
      for (var i = 0; i < 6; i++) {
        var cx = gx + (i % 3) * (cw + 18)
        var cy = gy + Math.floor(i / 3) * (ch + 18)
        cards.push(mk('rect', {}, { x: cx, y: cy, w: cw, h: ch }, { bg: '#ffffff', radius: 10 }, '商品卡-' + (i + 1)))
        cards.push(mk('rect', {}, { x: cx + 10, y: cy + 10, w: cw - 20, h: 92 }, { bg: '#eef2fb', radius: 8 }, '商品图-' + (i + 1)))
        cards.push(mk('text', { text: '商品名称 ' + (i + 1) }, { x: cx + 12, y: cy + 110, w: cw - 24, h: 20 }, { fs: 13, fw: 600 }, '品名-' + (i + 1)))
        cards.push(mk('text', { text: '¥ ' + (68 + i * 20) + '.00' }, { x: cx + 12, y: cy + 134, w: 120, h: 22 }, { fs: 14, fw: 700, color: '#d1483b' }, '价格-' + (i + 1)))
      }
      return [
        mk('head', {}, { x: 0, y: 0, w: W, h: 56 }, {}, '顶栏'),
        mk('h2', { title: '全部商品', sub: '共 128 件' }, { x: 24, y: 74, w: 240, h: 26 }, {}, '标题'),
        mk('rect', {}, { x: 24, y: 112, w: 260, h: 32 }, { bg: '#f2f5fb', radius: 8 }, '搜索框'),
        mk('button', { text: '全部' }, { x: 300, y: 112, w: 64, h: 32 }, {}, '筛选-全部'),
        mk('button', { text: '热销' }, { x: 372, y: 112, w: 64, h: 32 }, { bg: '#e8eefc', color: '#2f5fd0' }, '筛选-热销'),
        mk('button', { text: '新品' }, { x: 444, y: 112, w: 64, h: 32 }, { bg: '#e8eefc', color: '#2f5fd0' }, '筛选-新品'),
      ].concat(cards).concat([
        mk('text', { text: '第 1 / 12 页' }, { x: 24, y: gy + 2 * (ch + 18) + 8, w: 200, h: 20 }, { color: '#8d99ad', fs: 12 }, '分页'),
        mk('button', { text: '下一页 →' }, { x: W - 124, y: gy + 2 * (ch + 18) + 2, w: 100, h: 30, }, { bg: '#e8eefc', color: '#2f5fd0' }, '翻页按钮'),
      ])
    }
    if (key === 'pricing') {
      var tiers = ['基础版', '专业版', '团队版']
      var prices = ['¥ 0', '¥ 49', '¥ 199']
      var feats = ['1 个项目', '5 个项目 · 数据看板', '无限项目 · 团队协作']
      var out = [mk('h2', { title: '选择适合你的方案', sub: '随时升级或降级' }, { x: 24, y: 24, w: 420, h: 26 }, {}, '标题')]
      for (var j = 0; j < 3; j++) {
        var px = 24 + j * 292
        var on = j === 1
        out.push(mk('rect', {}, { x: px, y: 76, w: 268, h: 300 }, { bg: on ? '#eef3ff' : '#ffffff', radius: 12 }, '价格卡-' + tiers[j]))
        out.push(mk('text', { text: tiers[j] }, { x: px + 20, y: 96, w: 200, h: 22 }, { fs: 14, fw: 600 }, '档名-' + j))
        out.push(mk('text', { text: prices[j] }, { x: px + 20, y: 126, w: 200, h: 36 }, { fs: 26, fw: 700 }, '价格-' + j))
        out.push(mk('text', { text: feats[j] }, { x: px + 20, y: 176, w: 228, h: 40 }, { fs: 12, color: '#5b6779' }, '特性-' + j))
        out.push(mk('button', { text: on ? '立即升级' : '选择此方案' }, { x: px + 20, y: 320, w: 228, h: 36 }, on ? {} : { bg: '#eef1f6', color: '#5b6779' }, '行动-' + j))
      }
      out.push(mk('text', { text: '常见问题：可以随时取消？可以，本月内取消按天退款。' }, { x: 24, y: 396, w: Math.max(320, W - 48), h: 22 }, { color: '#8d99ad', fs: 12 }, 'FAQ'))
      return out
    }
    if (key === 'article') {
      return [
        mk('h2', { title: '如何把重复的界面做成可复用模板', sub: '2024-03-18 · 8 分钟阅读' }, { x: 24, y: 20, w: Math.max(320, W - 48), h: 26 }, {}, '标题'),
        mk('rect', { text: '封面图' }, { x: 24, y: 64, w: Math.max(320, W - 48), h: 160 }, { bg: '#eef2fb', radius: 10 }, '封面'),
        mk('text', { text: '做界面最浪费时间的不是画，而是每次从零画。把常见结构抽成模板，能省下大量重复劳动。' }, { x: 24, y: 244, w: Math.max(320, W - 48), h: 44 }, { fs: 13 }, '正文一'),
        mk('text', { text: '模板要满足两点：一是结构稳定，二是内容可替换。结构稳定才好放，内容可替换才不用每次改样式。' }, { x: 24, y: 298, w: Math.max(320, W - 48), h: 44 }, { fs: 13 }, '正文二'),
        mk('divider', {}, { x: 24, y: 356, w: Math.max(320, W - 48), h: 2 }, {}, '分隔线'),
        mk('text', { text: '评论（12）' }, { x: 24, y: 372, w: 200, h: 22 }, { fs: 13, fw: 600 }, '评论标题'),
        mk('rect', {}, { x: 24, y: 400, w: Math.max(280, W - 200), h: 64 }, { bg: '#f7f9fd', radius: 8 }, '评论输入'),
        mk('button', { text: '发表评论' }, { x: W - 132, y: 428, w: 108, h: 32 }, {}, '评论按钮'),
      ]
    }
    if (key === 'kanban') {
      var cols = ['待办', '进行中', '已完成']
      var kb = [mk('head', {}, { x: 0, y: 0, w: W, h: 56 }, {}, '顶栏'), mk('h2', { title: '迭代看板', sub: '本周 12 张卡' }, { x: 24, y: 74, w: 240, h: 26 }, {}, '标题')]
      for (var k = 0; k < 3; k++) {
        var kx = 24 + k * 288
        kb.push(mk('rect', {}, { x: kx, y: 116, w: 264, h: 380 }, { bg: '#f7f9fd', radius: 10 }, '列-' + cols[k]))
        kb.push(mk('text', { text: cols[k] }, { x: kx + 14, y: 130, w: 160, h: 22 }, { fs: 13, fw: 600 }, '列名-' + k))
        for (var m = 0; m < 3; m++) {
          var my = 162 + m * 96
          kb.push(mk('rect', {}, { x: kx + 12, y: my, w: 240, h: 80 }, { bg: '#ffffff', radius: 8 }, '卡-' + k + '-' + m))
          kb.push(mk('text', { text: '任务 ' + (k * 3 + m + 1) }, { x: kx + 24, y: my + 12, w: 210, h: 20 }, { fs: 12, fw: 600 }, '卡名-' + k + '-' + m))
          kb.push(mk('text', { text: '负责人 张小鱼 · 截止 03-2' + (k + m) }, { x: kx + 24, y: my + 38, w: 210, h: 20 }, { fs: 11, color: '#8d99ad' }, '卡副-' + k + '-' + m))
        }
      }
      return kb
    }
    if (key === 'pay') {
      return [
        mk('h2', { title: '确认支付', sub: '订单 #20240318-0042' }, { x: 24, y: 24, w: 320, h: 26 }, {}, '标题'),
        mk('text', { text: '应付金额' }, { x: 24, y: 72, w: 200, h: 20 }, { fs: 12, color: '#8d99ad' }, '金额标签'),
        mk('text', { text: '¥ 1,280.00' }, { x: 24, y: 94, w: 300, h: 40 }, { fs: 28, fw: 700 }, '金额'),
        mk('rect', {}, { x: 24, y: 152, w: Math.max(300, W - 48), h: 56 }, { bg: '#ffffff', radius: 8 }, '支付方式-微信'),
        mk('text', { text: '微信支付' }, { x: 44, y: 168, w: 200, h: 24 }, { fs: 13, fw: 600 }, '方式名-微信'),
        mk('shape', { shape: 'round' }, { x: W - 56, y: 168, w: 20, h: 20 }, { fillMode: 'solid', bg: '#2f5fd0' }, '选中-微信'),
        mk('rect', {}, { x: 24, y: 216, w: Math.max(300, W - 48), h: 56 }, { bg: '#ffffff', radius: 8 }, '支付方式-支付宝'),
        mk('text', { text: '支付宝' }, { x: 44, y: 232, w: 200, h: 24 }, { fs: 13, fw: 600 }, '方式名-支付宝'),
        mk('rect', {}, { x: 24, y: 280, w: Math.max(300, W - 48), h: 56 }, { bg: '#ffffff', radius: 8 }, '支付方式-银行卡'),
        mk('text', { text: '银行卡' }, { x: 44, y: 296, w: 200, h: 24 }, { fs: 13, fw: 600 }, '方式名-卡'),
        mk('button', { text: '确认支付 ¥1,280.00' }, { x: 24, y: 364, w: 260, h: 40 }, {}, '确认按钮'),
      ]
    }
    if (key === 'empty') {
      return [
        mk('shape', { shape: 'round' }, { x: mid(96), y: 160, w: 96, h: 96 }, { fillMode: 'solid', bg: '#e8eefc' }, '空图标'),
        mk('text', { text: '还没有内容' }, { x: mid(360), y: 280, w: 360, h: 28 }, { fs: 17, fw: 700, align: 'center' }, '空标题'),
        mk('text', { text: '新建第一条记录后，这里就会显示数据。' }, { x: mid(420), y: 314, w: 420, h: 22 }, { fs: 12, color: '#8d99ad', align: 'center' }, '空说明'),
        mk('button', { text: '＋ 新建', }, { x: mid(140), y: 356, w: 140, h: 38 }, {}, '空按钮'),
      ]
    }
    if (key === 'search') {
      var rows = []
      for (var r = 0; r < 4; r++) {
        rows.push(mk('rect', {}, { x: 200, y: 118 + r * 76, w: Math.max(300, W - 224), h: 64 }, { bg: '#ffffff', radius: 8 }, '结果-' + (r + 1)))
        rows.push(mk('text', { text: '搜索结果标题 ' + (r + 1) }, { x: 216, y: 128 + r * 76, w: 380, h: 20 }, { fs: 13, fw: 600 }, '结果标题-' + (r + 1)))
        rows.push(mk('text', { text: '这里是摘要文字，说明这条结果讲了什么。' }, { x: 216, y: 152 + r * 76, w: 460, h: 20 }, { fs: 11, color: '#8d99ad' }, '结果摘要-' + (r + 1)))
      }
      return [
        mk('h2', { title: '搜索', sub: '找到 128 条结果' }, { x: 24, y: 24, w: 260, h: 26 }, {}, '标题'),
        mk('rect', {}, { x: 24, y: 66, w: Math.max(300, W - 48), h: 36 }, { bg: '#f2f5fb', radius: 8 }, '搜索框'),
        mk('text', { text: '输入关键词后回车' }, { x: 40, y: 76, w: 300, h: 18 }, { color: '#8d99ad', fs: 12 }, '搜索提示'),
        mk('rect', {}, { x: 24, y: 118, w: 160, h: 300 }, { bg: '#f7f9fd', radius: 10 }, '筛选栏'),
        mk('text', { text: '分类' }, { x: 40, y: 132, w: 120, h: 20 }, { fs: 12, fw: 600 }, '筛选标题'),
        mk('text', { text: '全部 / 文档 / 图片 / 视频' }, { x: 40, y: 160, w: 130, h: 80 }, { fs: 12, color: '#5b6779' }, '筛选项'),
      ].concat(rows)
    }
    if (key === 'm-pay') {
      return [
        mk('rect', {}, { x: 0, y: 0, w: W, h: H }, { bg: '#ffffff', radius: 12 }, '弹窗底'),
        mk('text', { text: '确认支付' }, { x: 20, y: 18, w: W - 40, h: 26 }, { fs: 15, fw: 700 }, '标题'),
        mk('text', { text: '¥ 1,280.00' }, { x: 20, y: 56, w: W - 40, h: 38 }, { fs: 24, fw: 700 }, '金额'),
        mk('text', { text: '微信支付 · 项目协作专业版（年付）' }, { x: 20, y: 100, w: W - 40, h: 22 }, { fs: 12, color: '#8d99ad' }, '说明'),
        mk('button', { text: '取消' }, { x: 20, y: H - 56, w: 96, h: 34 }, { bg: '#eef1f6', color: '#5b6779' }, '取消'),
        mk('button', { text: '确认支付' }, { x: W - 136, y: H - 56, w: 116, h: 34 }, {}, '确认'),
      ]
    }
    if (key === 'm-warn') {
      return [
        mk('rect', {}, { x: 0, y: 0, w: W, h: H }, { bg: '#ffffff', radius: 12 }, '弹窗底'),
        mk('text', { text: '此操作有风险' }, { x: 20, y: 18, w: W - 40, h: 26 }, { fs: 15, fw: 700, color: '#c0392b' }, '标题'),
        mk('text', { text: '继续后会清空该画布上的所有元素，且无法撤销。建议先导出备份。' }, { x: 20, y: 56, w: W - 40, h: 56 }, { fs: 12, color: '#5b6779' }, '说明'),
        mk('button', { text: '取消' }, { x: 20, y: H - 56, w: 96, h: 34 }, { bg: '#eef1f6', color: '#5b6779' }, '取消'),
        mk('button', { text: '仍然继续' }, { x: W - 136, y: H - 56, w: 116, h: 34 }, { bg: '#c0392b', color: '#ffffff' }, '危险按钮'),
      ]
    }
    if (key === 'm-success') {
      return [
        mk('rect', {}, { x: 0, y: 0, w: W, h: H }, { bg: '#ffffff', radius: 12 }, '弹窗底'),
        mk('shape', { shape: 'round' }, { x: Math.round(W / 2) - 24, y: 20, w: 48, h: 48 }, { fillMode: 'solid', bg: '#34d399' }, '成功图标'),
        mk('text', { text: '支付成功' }, { x: 20, y: 84, w: W - 40, h: 26 }, { fs: 15, fw: 700, align: 'center' }, '标题'),
        mk('text', { text: '已发送收据到你的邮箱，可随时在订单里查看。' }, { x: 20, y: 114, w: W - 40, h: 40 }, { fs: 12, color: '#8d99ad', align: 'center' }, '说明'),
        mk('button', { text: '完成' }, { x: Math.round(W / 2) - 60, y: H - 58, w: 120, h: 36 }, {}, '完成按钮'),
      ]
    }
`
rep(fallbackAnchor, branches + fallbackAnchor)

fs.writeFileSync(F, s, 'utf8')
console.log('patched', n, 'edits; size', s.length)
