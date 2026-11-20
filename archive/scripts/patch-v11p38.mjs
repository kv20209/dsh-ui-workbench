import fs from 'node:fs'
const F = 'plugin/client.js'
let s = fs.readFileSync(F, 'utf8')
function rep(a, b) {
  const n = s.split(a).length - 1
  if (n !== 1) throw new Error('anchor x' + n + ': ' + a.slice(0, 80))
  s = s.replace(a, b)
}
rep(`var DROPZONE_HTML = '<div class="uis-dropzone" data-lay-drop="1">拖到这里的成员会移出组</div>'`,
  `var DROPZONE_HTML = '<div class="uis-dropzone" data-lay-drop="1">↩ 拖到这里 = 移出整体（组里的成员）</div>'`)
rep(`'<span class="uis-lpname">' + esc(doc.pageName || '画布') + '</span><i class="uis-lcnt">' + curEls.length + '</i></div>'`,
  `'<span class="uis-lpname">' + esc(doc.pageName || '画布') + '</span><i class="uis-lcnt">' + curEls.length + '</i></div>' + DROPZONE_HTML`)
rep(`'</div>'\n        html += DROPZONE_HTML\n        return html`, `'</div>'\n        return html`)
rep('.uis-dropzone{margin:10px 0 0;height:30px;border:1px dashed #2a3442;border-radius:7px;display:grid;place-items:center;font-size:10.5px;color:#6b7386}',
  '.uis-dropzone{position:sticky;top:0;z-index:3;margin:6px 10px 4px;height:24px;border:1px dashed #33405a;border-radius:7px;display:grid;place-items:center;font-size:10.5px;color:#7d879b;background:#151a22}.uis-dropzone:hover{border-color:#4f7cff;color:#a9b8ff}')
rep('.uis-lgx{', '.uis-lgx{padding:0 3px;font-size:12px;')
fs.writeFileSync(F, s, 'utf8')
console.log('ok', s.length)
