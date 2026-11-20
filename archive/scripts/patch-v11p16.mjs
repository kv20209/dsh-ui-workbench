import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
let n = 0
const rep = (a, b) => {
  const c = s.split(a).length - 1
  if (c !== 1) throw new Error('anchor x' + c + ': ' + a.slice(0, 90))
  s = s.replace(a, b); n++
}

// 导出 CSS：弹层居中 + 遮罩覆盖整屏
rep(
  `        '.uis-popwrap{position:fixed;inset:0;z-index:90}\\n' +\n` +
  `        '.uis-popback{position:absolute;inset:0;background:rgba(8,12,20,.45)}\\n' +\n` +
  `        '.uis-pop{position:absolute;overflow:hidden;background:#fff;border-radius:10px;box-shadow:0 18px 60px rgba(0,0,0,.4)}\\n' +`,
  `        '.uis-popwrap{position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;padding:24px}\\n' +\n` +
  `        '.uis-popback{position:absolute;inset:0;background:rgba(8,12,20,.45)}\\n' +\n` +
  `        '.uis-pop{position:relative;overflow:hidden;background:#fff;border-radius:10px;box-shadow:0 18px 60px rgba(0,0,0,.4);max-width:96vw;max-height:92vh}\\n' +`,
)

fs.writeFileSync(F, s, 'utf8')
console.log('patched', n, 'edits; size', s.length)
