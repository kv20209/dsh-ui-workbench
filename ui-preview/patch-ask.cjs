const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')

const oldCss = [
  '  .uis-ask{background:#151b26;border:1px solid #2a3446;border-radius:10px;padding:12px;width:280px;box-shadow:0 16px 50px rgba(0,0,0,.5)}',
  '  .uis-ask-t{font-size:12px;color:#9fb0c8;margin-bottom:8px}',
  '  .uis-ask-i{width:100%;height:30px;border-radius:7px;border:1px solid #2a3446;background:#0f141d;color:#e7edf7;padding:0 8px;font-size:12px;outline:none;font-family:inherit}',
  '  .uis-ask-i:focus{border-color:#4f7cff}'
].join('\n')

const newCss = [
  '  .uis-ask{background:#151b26;border:1px solid #2a3446;border-radius:12px;width:300px;box-shadow:0 20px 60px rgba(0,0,0,.55);overflow:hidden}',
  '  .uis-ask-h{padding:12px 14px 0;font-size:12.5px;font-weight:600;color:#e7edf7}',
  '  .uis-ask-t{font-size:10.5px;color:#7b8496;padding:4px 14px 10px}',
  '  .uis-ask-i{display:block;width:calc(100% - 28px);margin:0 14px;height:30px;border-radius:7px;border:1px solid #2a3446;background:#0f141d;color:#e7edf7;padding:0 8px;font-size:12px;outline:none;font-family:inherit;box-sizing:border-box}',
  '  .uis-ask-i:focus{border-color:#4f7cff}',
  '  .uis-ask-f{display:flex;justify-content:flex-end;gap:8px;padding:12px 14px 14px}',
  '  .uis-ask-b{height:28px;min-width:64px;padding:0 12px;border-radius:7px;border:1px solid #2a3446;background:#1b2230;color:#cfd6e4;font-size:12px;font-family:inherit;cursor:pointer}',
  '  .uis-ask-b:hover{background:#232c3d}',
  '  .uis-ask-b.pri{background:#2f5df0;border-color:#2f5df0;color:#fff}',
  '  .uis-ask-b.pri:hover{background:#3b68f5}'
].join('\n')

if (!c.includes(oldCss)) throw new Error('CSS block not found')
c = c.replace(oldCss, newCss)

const oldHtml = `wrap.innerHTML = '<div class="uis-ask"><div class="uis-ask-t"></div><input class="uis-ask-i" /></div>'`
const newHtml = `wrap.innerHTML = '<div class="uis-ask"><div class="uis-ask-h"></div><div class="uis-ask-t"></div><input class="uis-ask-i" /><div class="uis-ask-f"><button class="uis-ask-b" data-ask="0">取消</button><button class="uis-ask-b pri" data-ask="1">确定</button></div></div>'`
if (!c.includes(oldHtml)) throw new Error('innerHTML line not found')
c = c.replace(oldHtml, newHtml)

const oldTitle = `wrap.querySelector('.uis-ask-t').textContent = title`
const newTitle = `wrap.querySelector('.uis-ask-h').textContent = title || '输入'\n  wrap.querySelector('.uis-ask-t').textContent = '回车确定 · Esc 取消'`
if (!c.includes(oldTitle)) throw new Error('title line not found')
c = c.replace(oldTitle, newTitle)

const oldMask = `wrap.addEventListener('mousedown', function (e) { if (e.target === wrap) fin(false) })`
const newMask = oldMask + `\n  wrap.querySelectorAll('.uis-ask-b').forEach(function (b) { b.addEventListener('click', function () { fin(b.getAttribute('data-ask') === '1') }) })`
if (!c.includes(oldMask)) throw new Error('mask line not found')
c = c.replace(oldMask, newMask)

fs.writeFileSync(p, c, 'utf8')
console.log('patched')
