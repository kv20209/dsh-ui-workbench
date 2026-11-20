const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const anchor = "colorField('背景色', doc.bg || '#ffffff', function (c) { docPatch({ bg: c }, 'cbg') }),"
if (!c.includes(anchor)) throw new Error('canvas bg row missing')
if (!c.includes("'uis-drop'")) {
  const ins = anchor + `\n            h('button', {\n              className: 'uis-drop',\n              title: '吸管取色：可从屏幕任意位置吸取颜色',\n              onClick: function () {\n                var ED = window.EyeDropper\n                if (!ED) { tip('当前环境不支持系统吸管（需要 Chromium 95+）'); return }\n                try {\n                  new ED().open().then(function (r) {\n                    if (r && r.sRGBHex) { docPatch({ bg: r.sRGBHex }, 'cbg'); tip('已吸取 ' + r.sRGBHex)\n                    }\n                  })['catch'](function () {})\n                } catch (e) { tip('吸管打开失败：' + (e && e.message ? e.message : e)) }\n              },\n            }, '\\u25C9'),`
  c = c.replace(anchor, ins)
  c = c.replace('var CSS = `', "var CSS = `\n.uis-drop{margin-left:6px;width:26px;height:26px;border-radius:7px;border:1px solid #2a3446;background:#1b2230;color:#c3ccdb;font-size:13px;line-height:1;cursor:pointer}\n.uis-drop:hover{border-color:#4f7cff;color:#fff;background:#212b3c}\n.uis-drop:active{transform:translateY(1px)}")
}
fs.writeFileSync(p, c, 'utf8')
console.log('eyedropper added')
