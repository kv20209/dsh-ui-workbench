// 一次性补丁：UI 稿 v0.8 —— 图层去锁 + 底部工具条 + 右键菜单视图
import fs from 'node:fs'
import path from 'node:path'

const HERE = import.meta.dirname
const FILE = path.join(HERE, 'mockups.html')
let t = fs.readFileSync(FILE, 'utf8')
const before = t.length
const log = []

// 1) 图层行：眼睛图标移到左侧、去掉锁图标
const rowRe =
  /<div class="ly-row([^"]*)"><b class="ly-ico"><\/b><span class="ly-name">([^<]*)<\/span><i class="ly-act">([◉◌])<\/i><i class="ly-act">(?:🔒|🔓)<\/i><\/div>/g
let rows = 0
t = t.replace(rowRe, (m, cls, name, eye) => {
  rows++
  return `<div class="ly-row${cls}"><i class="ly-act">${eye}</i><b class="ly-ico"></b><span class="ly-name">${name}</span></div>`
})
log.push(`rows=${rows}`)

// 2) 图层说明文字
const noteOld = '拖动行可换归属：拖到别的页面＝移过去；点行＝选中并跳到它所在画布。◉/◌ 编辑隐藏，🔒 锁定。双击行改名。'
const noteNew = '点行＝选中；Shift 点行＝多选；双击行＝改名；上下拖行＝调层级；拖到「其他页面」＝移到那页。◉/◌ 编辑时隐藏。'
if (t.includes(noteOld)) { t = t.replace(noteOld, noteNew); log.push('note=1') } else log.push('note=0')

// 3) 底部工具条
const bar = '<div class="ly-bar"><button>绑定所选</button><button>解绑</button><button>删除</button></div>\n        '
if (t.includes('class="ly-bar"')) { log.push('bar=already') } else if (t.includes('<div class="ly-note">')) {
  t = t.replace('<div class="ly-note">', bar + '<div class="ly-note">')
  log.push('bar=1')
}

// 4) 样式
const css = `
  .ly-bar{display:flex;gap:6px;padding:10px 12px 2px}
  .ly-bar button{flex:1;height:26px;border-radius:7px;border:1px solid #2a3242;background:#1b2230;color:#cfd6e4;font-size:11px;font-family:inherit}
  .ctx-menu{position:fixed;display:none;z-index:30;min-width:214px;background:#1b2230;border:1px solid #2c3547;border-radius:10px;padding:6px;box-shadow:0 18px 40px rgba(0,0,0,.55)}
  body.ctx-open .ctx-menu{display:block}
  .ctx-menu .mt{font-size:10px;color:#5d6679;padding:2px 9px 4px}
  .ctx-menu .mi{height:26px;display:flex;align-items:center;justify-content:space-between;padding:0 9px;border-radius:6px;font-size:12px;color:#cfd6e4}
  .ctx-menu .mi em{font-style:normal;font-size:11px;color:#69718a}
  .ctx-menu .mi:hover{background:#25314a;color:#fff}
  .ctx-menu .sep{height:1px;background:#2a3242;margin:5px 4px}
`
if (!t.includes('.ctx-menu{position:fixed')) { t = t.replace('</style>', css + '</style>'); log.push('css=1') }

// 5) 菜单标记
const items = [
  ['编辑文字', '双击'],
  ['重命名…', ''],
  ['sep'],
  ['复制', 'Ctrl+C'],
  ['剪切', 'Ctrl+X'],
  ['粘贴', 'Ctrl+V'],
  ['复制一份', 'Ctrl+J'],
  ['删除', 'Del'],
  ['sep'],
  ['置顶', 'Ctrl+Shift+]'],
  ['上移一层', 'Ctrl+]'],
  ['下移一层', 'Ctrl+['],
  ['置底', 'Ctrl+Shift+['],
  ['sep'],
  ['绑定成一个整体', 'Ctrl+G'],
  ['左对齐', ''],
  ['水平居中', ''],
  ['右对齐', ''],
  ['sep'],
  ['编辑时隐藏', ''],
]
const menuHtml =
  '<div class="ctx-menu" style="left:660px;top:430px">' +
  '<div class="mt">按钮</div>' +
  items.map((i) => (i[0] === 'sep' ? '<div class="sep"></div>' : `<div class="mi"><span>${i[0]}</span><em>${i[1]}</em></div>`)).join('') +
  '</div>\n\n'
if (!t.includes('class="ctx-menu"')) { t = t.replace('<!-- export modal -->', menuHtml + '<!-- export modal -->'); log.push('menu=1') }

// 6) 版本号
const verBefore = 'v1.10 需求 · UI 稿 v0.7'
if (t.includes(verBefore)) { t = t.replace(verBefore, 'v1.11 需求 · UI 稿 v0.8'); log.push('ver=1') } else log.push('ver=0')

// 7) view=menu：按 main 视图 + 打开菜单
const anchor = "if (v === 'layers') tabTo('layer');"
const add = anchor + "\n  if (v === 'menu') { document.body.dataset.view = 'main'; document.body.classList.add('ctx-open'); }"
if (t.includes(anchor) && !t.includes("v === 'menu'")) { t = t.replace(anchor, add); log.push('view=1') }
// 菜单视图也要显示「按钮」被选中：main 视图本来就有选中框

fs.writeFileSync(FILE, t)
console.log('patched', before, '->', t.length, JSON.stringify(log))
