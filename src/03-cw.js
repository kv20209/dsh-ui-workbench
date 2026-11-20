    var cw = 200, ch = 74
    var cx = Math.max(12, Math.round((list._w || 900) - cw - 24))
    var cy = Math.max(12, Math.round((list._h || 640) - ch - 96))
    var hit = list.some(function (e) {
      return !(e.x + e.w <= cx || e.x >= cx + cw || e.y + e.h <= cy || e.y >= cy + ch)
    })
    if (!hit) {
      var chartEl = el('chart', { title: '趋势' }, { x: cx, y: cy, w: cw, h: ch })
      chartEl.style = Object.assign({}, chartEl.style || {}, { accent: acc })
      chartEl.name = '迷你趋势图'
      list = list.concat([chartEl])
    }
  }
  return list
}
function presetEls(key, canvasW, canvasH) {
    var W = canvasW || 900
    var H = canvasH || 640
    var mk = function (kind, props, box, style, name) {
      var e = el(kind, props, box)
      if (style) e.style = Object.assign({}, e.style || {}, style)
      if (name) e.name = name
      return e
    }
    var mid = function (w) { return Math.round((W - w) / 2) }
    if (key === 'login') {
      return [
        mk('rect', {}, { x: mid(320), y: 80, w: 320, h: 300 }, { bg: '#ffffff', radius: 12 }, '登录卡片'),
        mk('text', { text: '欢迎回来' }, { x: mid(320) + 32, y: 108, w: 256, h: 30 }, { fs: 18, fw: 700 }, '标题'),
        mk('text', { text: '登录后继续管理你的项目' }, { x: mid(320) + 32, y: 136, w: 256, h: 20 }, { color: '#8d99ad', fs: 12 }, '副标题'),
        mk('rect', {}, { x: mid(320) + 32, y: 172, w: 256, h: 34 }, { bg: '#f2f5fb', radius: 8 }, '账号框'),
        mk('rect', {}, { x: mid(320) + 32, y: 214, w: 256, h: 34 }, { bg: '#f2f5fb', radius: 8 }, '密码框'),
        mk('button', { text: '登 录' }, { x: mid(320) + 32, y: 266, w: 256, h: 36 }, {}, '登录按钮'),
        mk('text', { text: '还没有账号？点这里注册' }, { x: mid(320) + 32, y: 314, w: 256, h: 20 }, { color: '#2f5fd0', fs: 12 }, '注册提示'),
      ]
    }
    if (key === 'dashboard') {
      return [
        mk('head', {}, { x: 0, y: 0, w: W, h: 56 }, {}, '顶栏'),
        mk('side', {}, { x: 0, y: 56, w: 168, h: Math.max(200, H - 56) }, {}, '侧栏'),
        mk('h2', { title: '经营概览', sub: '更新于 02:40' }, { x: 186, y: 76, w: 300, h: 26 }, {}, '区块标题'),
        mk('stat', { label: '活跃用户', value: '12,480', hint: '+ 8.2% 环比昨日' }, { x: 186, y: 112, w: 224, h: 92 }, {}, '统计卡-用户'),
        mk('stat', { label: '新增订单', value: '3,206', hint: '+ 3.4% 环比昨日' }, { x: 422, y: 112, w: 224, h: 92 }, {}, '统计卡-订单'),
        mk('stat', { label: '失败率', value: '0.42%', hint: '- 0.11% 环比昨日' }, { x: 658, y: 112, w: 224, h: 92 }, {}, '统计卡-失败率'),
        mk('chart', { title: '近 7 日趋势' }, { x: 186, y: 220, w: 384, h: 196 }, {}, '趋势图'),
        mk('rect', { text: '插槽：报表区' }, { x: 586, y: 220, w: 296, h: 196 }, { bg: '#f7f9fd', radius: 10 }, '报表占位'),
        mk('table', { title: '最近记录' }, { x: 186, y: 432, w: Math.max(320, W - 186 - 24), h: 160 }, {}, '记录表'),
      ]
    }
    if (key === 'list') {
      return [
        mk('h2', { title: '订单列表', sub: '共 128 条' }, { x: 24, y: 24, w: 300, h: 26 }, {}, '标题'),
        mk('rect', {}, { x: 24, y: 64, w: 260, h: 34 }, { bg: '#f2f5fb', radius: 8 }, '搜索框'),
        mk('text', { text: '搜索订单号 / 手机号' }, { x: 40, y: 72, w: 220, h: 18 }, { color: '#8d99ad', fs: 12 }, '搜索提示'),
        mk('button', { text: '新建订单' }, { x: W - 124, y: 64, w: 100, h: 34 }, {}, '新建按钮'),
        mk('table', { title: '全部订单' }, { x: 24, y: 116, w: Math.max(320, W - 48), h: 320 }, {}, '数据表格'),
        mk('text', { text: '第 1 / 12 页' }, { x: 24, y: 456, w: 200, h: 20 }, { color: '#8d99ad', fs: 12 }, '分页'),
        mk('button', { text: '导出 CSV' }, { x: W - 124, y: 452, w: 100, h: 32 }, { bg: '#e8eefc', color: '#2f5fd0' }, '导出按钮'),
      ]
    }
    if (key === 'settings') {
      return [
        mk('h2', { title: '设置', sub: '改动立即保存' }, { x: 24, y: 24, w: 300, h: 26 }, {}, '标题'),
        mk('text', { text: '通知' }, { x: 24, y: 76, w: 120, h: 22 }, { fs: 13, fw: 600 }, '分组-通知'),
        mk('text', { text: '新消息提醒' }, { x: 24, y: 108, w: 200, h: 22 }, {}, '行-新消息'),
        mk('button', { text: '已开启' }, { x: W - 104, y: 104, w: 80, h: 28 }, { bg: '#e7f6ec', color: '#1c8b46' }, '开关-新消息'),
        mk('text', { text: '声音提示' }, { x: 24, y: 148, w: 200, h: 22 }, {}, '行-声音'),
        mk('button', { text: '已关闭' }, { x: W - 104, y: 144, w: 80, h: 28 }, { bg: '#f2f4f8', color: '#8d99ad' }, '开关-声音'),
        mk('text', { text: '隐私' }, { x: 24, y: 196, w: 120, h: 22 }, { fs: 13, fw: 600 }, '分组-隐私'),
        mk('text', { text: '允许手机号被搜索到' }, { x: 24, y: 228, w: 240, h: 22 }, {}, '行-手机号'),
        mk('button', { text: '已关闭' }, { x: W - 104, y: 224, w: 80, h: 28 }, { bg: '#f2f4f8', color: '#8d99ad' }, '开关-手机号'),
        mk('button', { text: '保存设置' }, { x: 24, y: 276, w: 120, h: 36 }, {}, '保存按钮'),
      ]
    }
    if (key === 'form') {
      return [
        mk('h2', { title: '提交表单', sub: '带 * 为必填' }, { x: 24, y: 24, w: 300, h: 26 }, {}, '标题'),
        mk('text', { text: '联系人 *' }, { x: 24, y: 68, w: 120, h: 20 }, { fs: 12, color: '#5b6779' }, '标签-联系人'),
        mk('rect', {}, { x: 24, y: 90, w: 320, h: 34 }, { bg: '#ffffff', radius: 8 }, '输入-联系人'),
        mk('text', { text: '手机号 *' }, { x: 24, y: 136, w: 120, h: 20 }, { fs: 12, color: '#5b6779' }, '标签-手机号'),
        mk('rect', {}, { x: 24, y: 158, w: 320, h: 34 }, { bg: '#ffffff', radius: 8 }, '输入-手机号'),
        mk('text', { text: '备注' }, { x: 24, y: 204, w: 120, h: 20 }, { fs: 12, color: '#5b6779' }, '标签-备注'),
        mk('rect', {}, { x: 24, y: 226, w: 460, h: 76 }, { bg: '#ffffff', radius: 8 }, '输入-备注'),
        mk('button', { text: '提交' }, { x: 24, y: 320, w: 120, h: 36 }, {}, '提交按钮'),
        mk('button', { text: '取消' }, { x: 156, y: 320, w: 96, h: 36 }, { bg: '#eef1f6', color: '#5b6779' }, '取消按钮'),
      ]
    }
    if (key === 'detail') {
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
    if (key === 'profile') {
      return [
        mk('head', {}, { x: 0, y: 0, w: W, h: 56 }, {}, '顶栏'),
        mk('shape', { shape: 'round' }, { x: 24, y: 84, w: 72, h: 72 }, { fillMode: 'solid', bg: '#c7d6ff' }, '头像'),
        mk('text', { text: '张小鱼' }, { x: 112, y: 90, w: 200, h: 26 }, { fs: 17, fw: 700 }, '姓名'),
        mk('text', { text: '产品设计 · 加入 2023 年' }, { x: 112, y: 120, w: 260, h: 20 }, { color: '#8d99ad', fs: 12 }, '简介'),
        mk('stat', { label: '项目数', value: '18', hint: '本月 +3' }, { x: 24, y: 180, w: 200, h: 88 }, {}, '信息卡-项目'),
        mk('stat', { label: '完成任务', value: '246', hint: '完成率 92%' }, { x: 236, y: 180, w: 200, h: 88 }, {}, '信息卡-任务'),
        mk('stat', { label: '被赞', value: '1,024', hint: '本周 +56' }, { x: 448, y: 180, w: 200, h: 88 }, {}, '信息卡-赞'),
        mk('button', { text: '编辑资料' }, { x: 24, y: 292, w: 120, h: 34 }, {}, '编辑按钮'),
        mk('button', { text: '退出登录' }, { x: 156, y: 292, w: 120, h: 34 }, { bg: '#fdeceb', color: '#c0392b' }, '退出按钮'),
      ]
    }
    if (key === 'm-confirm') {
      return [
        mk('rect', {}, { x: 0, y: 0, w: W, h: H }, { bg: '#ffffff', radius: 0 }, '弹窗底'),
        mk('text', { text: '确认删除？' }, { x: 20, y: 20, w: W - 40, h: 26 }, { fs: 15, fw: 700 }, '弹窗标题'),
        mk('text', { text: '删除后不可恢复，确定要删除这条记录吗？' }, { x: 20, y: 56, w: W - 40, h: 40 }, { color: '#5b6779', fs: 12 }, '说明'),
        mk('button', { text: '取消' }, { x: W - 200, y: H - 52, w: 80, h: 32 }, { bg: '#eef1f6', color: '#5b6779' }, '取消按钮'),
        mk('button', { text: '确定删除' }, { x: W - 108, y: H - 52, w: 88, h: 32 }, { bg: '#e5533d', color: '#ffffff' }, '确定按钮'),
      ]
    }
    if (key === 'm-form') {
      return [
        mk('rect', {}, { x: 0, y: 0, w: W, h: H }, { bg: '#ffffff', radius: 0 }, '弹窗底'),
        mk('text', { text: '填写信息' }, { x: 20, y: 18, w: W - 40, h: 24 }, { fs: 15, fw: 700 }, '弹窗标题'),
        mk('rect', {}, { x: 20, y: 56, w: W - 40, h: 32 }, { bg: '#f2f5fb', radius: 8 }, '输入-1'),
        mk('rect', {}, { x: 20, y: 96, w: W - 40, h: 32 }, { bg: '#f2f5fb', radius: 8 }, '输入-2'),
        mk('button', { text: '提交' }, { x: W - 108, y: H - 50, w: 88, h: 32 }, {}, '提交按钮'),
      ]
    }
    if (key === 'm-toast') {
      return [
        mk('rect', {}, { x: 0, y: 0, w: W, h: H }, { bg: '#1f2937', radius: 0 }, '提示底'),
        mk('shape', { shape: 'round' }, { x: 20, y: Math.round(H / 2) - 12, w: 24, h: 24 }, { fillMode: 'solid', bg: '#34d399' }, '状态点'),
        mk('text', { text: '已保存' }, { x: 56, y: Math.round(H / 2) - 10, w: W - 80, h: 24 }, { fs: 13, fw: 600, color: '#ffffff' }, '提示文案'),
      ]
    }
    if (key === 'ecom') {
      var cards = []
      var cw = 268
      var ch = 168
      var gx = 24
      var gy = 166
      for (var i = 0; i < 6; i++) {
        var cx = gx + (i % 3) * (cw + 18)
        var cy = gy + Math.floor(i / 3) * (ch + 18)
        cards.push(mk('rect', {}, { x: cx, y: cy, w: cw, h: ch }, { bg: '#ffffff', radius: 10 }, '商品卡-' + (i + 1)))
        cards.push(mk('rect', {}, { x: cx + 10, y: cy + 10, w: cw - 20, h: 92 }, { bg: '#eef2fb', radius: 8 }, '商品图-' + (i + 1)))
        cards.push(mk('text', { text: '商品名称 ' + (i + 1) }, { x: cx + 12, y: cy + 110, w: cw - 24, h: 20 }, { fs: 13, fw: 600 }, '品名-' + (i + 1)))
        cards.push(mk('text', { text: '¥ ' + (68 + i * 20) + '.00' }, { x: cx + 12, y: cy + 134, w: 120, h: 22 }, { fs: 14, fw: 700, color: '#d1483b' }, '价格-' + (i + 1)))
      }
      return [
        mk('rect', {}, { x: 0, y: 0, w: W, h: 56 }, { bg: '#2f5fd0', fillMode: 'solid' }, '顶栏'),
        mk('text', { text: '商城 · 商品管理' }, { x: 24, y: 16, w: 300, h: 24 }, { color: '#ffffff', fs: 16, fw: 600 }, '顶栏标题'),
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