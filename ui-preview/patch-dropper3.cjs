const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const anchor = "colorField('背景色', st.bg || '#ffffff', function (c) { stylePatch({ bg: c, fillMode: 'solid' }, 'bgpick') }),"
if (!c.includes(anchor)) throw new Error('element bg row missing')
if (!c.includes("'bgpick' }),\n              eyeBtn")) {
  const btn = `\n              eyeBtn(function (hex) { stylePatch({ bg: hex, fillMode: 'solid' }, 'bgpick') }),`
  c = c.replace(anchor, `h('div', { className: 'uis-drow' },\n              ` + anchor + btn + `\n            ),`)
}
// 共用吸管按钮工厂（放在 numField 前）
if (!c.includes('function eyeBtn(')) {
  c = c.replace('      function numField(label, value, onChange, suffix) {',
`      function eyeBtn(onPick) {
        return h('button', {
          className: 'uis-drop',
          title: '吸管取色：可从屏幕任意位置吸取颜色',
          onClick: function () {
            var ED = window.EyeDropper
            if (!ED) { tip('当前环境不支持系统吸管（需要 Chromium 95+）'); return }
            try {
              new ED().open().then(function (r) {
                if (r && r.sRGBHex) { onPick(r.sRGBHex); tip('已吸取 ' + r.sRGBHex) }
              })['catch'](function () {})
            } catch (e) { tip('吸管打开失败：' + (e && e.message ? e.message : e)) }
          },
        }, '\\u25C9')
      }

      function numField(label, value, onChange, suffix) {`)
}
fs.writeFileSync(p, c, 'utf8')
console.log('element dropper added')
