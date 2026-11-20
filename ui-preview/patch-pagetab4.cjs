const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')

// 把「＋ 页面 / ＋ 弹窗」两个按钮从可滚动的页签条里移出来，放到页签条之后固定显示
const oldAdd = `            h('div', { className: 'uis-pagetab add', title: '新建页面', onClick: function () { addPage() } }, '＋ 页面'),
            h('div', { className: 'uis-pagetab add', title: '新建弹窗（画布上的小确认窗）', onClick: function () { addModal() } }, '＋ 弹窗'),
            h('i', { className: 'uis-vline', style: { margin: '0 10px 0 4px', height: '16px' } }),
`
if (!c.includes(oldAdd)) throw new Error('add-block not found')

c = c.replace(oldAdd, `          ),
          h('div', { className: 'uis-padd' },
            h('div', { className: 'uis-pagetab add', title: '新建页面', onClick: function () { addPage() } }, '＋ 页面'),
            h('div', { className: 'uis-pagetab add', title: '新建弹窗（画布上的小确认窗）', onClick: function () { addModal() } }, '＋ 弹窗'),
          ),
          h('i', { className: 'uis-vline', style: { margin: '0 10px 0 4px', height: '16px' } }),
`)

// 调整弹性：页签条与尺寸胶囊都允许收缩，但页签保底更宽
c = c.replace(`.uis-pages{display:flex;align-items:center;gap:6px;flex:1 1 300px;min-width:210px;`,
              `.uis-pages{display:flex;align-items:center;gap:6px;flex:1 1 360px;min-width:260px;`)
c = c.replace(`.uis-top>.uis-pills{flex:0 1 auto;min-width:0;`,
              `.uis-top>.uis-padd{display:flex;align-items:center;gap:6px;flex:0 0 auto}
.uis-top>.uis-pills{flex:0 1 auto;min-width:0;`)

fs.writeFileSync(p, c, 'utf8')
console.log('add buttons moved out of scroll strip')
