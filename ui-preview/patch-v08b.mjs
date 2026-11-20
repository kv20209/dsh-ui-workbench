// 微调：单元素右键菜单里去掉「绑定成一个整体」，补变换三项
import fs from 'node:fs'
import path from 'node:path'
const FILE = path.join(import.meta.dirname, 'mockups.html')
let t = fs.readFileSync(FILE, 'utf8')
const before = t.length
t = t.replace('<div class="sep"></div><div class="mi"><span>绑定成一个整体</span><em>Ctrl+G</em></div>', '<div class="sep"></div>')
t = t.replace(
  '<div class="mi"><span>右对齐</span><em></em></div><div class="sep"></div>',
  '<div class="mi"><span>右对齐</span><em></em></div><div class="sep"></div><div class="mi"><span>水平翻转</span><em></em></div><div class="mi"><span>垂直翻转</span><em></em></div><div class="mi"><span>旋转 90°</span><em></em></div><div class="sep"></div>',
)
t = t.replace('class="ctx-menu" style="left:660px;top:430px"', 'class="ctx-menu" style="left:742px;top:404px"')
fs.writeFileSync(FILE, t)
console.log('ok', before, '->', t.length)
