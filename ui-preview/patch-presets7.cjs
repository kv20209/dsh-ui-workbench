const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const keys = ['dashboard', 'detail', 'report', 'list', 'grid', 'login', 'form', 'settings', 'profile', 'empty', 'pricing', 'mobile']
let n = 0
for (const k of keys) {
  const start = c.indexOf("['" + k + "',")
  if (start < 0) continue
  const end = c.indexOf('],', start)
  if (end < 0) continue
  const line = c.slice(start, end)
  if (line.includes("'页面'")) continue
  c = c.slice(0, start) + line + ", '页面'" + c.slice(end)
  n++
}
const mi = c.indexOf("['mobile',")
if (mi >= 0) {
  const mEnd = c.indexOf('],', mi)
  const ins = ",\n['m-confirm', '确认弹窗', '标题 + 一句话 + 两个按钮', '弹窗'],\n['m-form', '表单弹窗', '三个输入 + 提交', '弹窗'],\n['m-toast', '轻提示', '一句话提示条', '弹窗']"
  c = c.slice(0, mEnd) + ins + c.slice(mEnd)
}
c = c.replace('var built = buildPreset(shape)', 'var built = presetEls(shape, docRef.current.w, docRef.current.h)')
fs.writeFileSync(p, c, 'utf8')
console.log('rows=' + n)
