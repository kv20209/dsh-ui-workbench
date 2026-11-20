const fs = require('fs')
const p = 'C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n')

// 隐藏自定义滚动指示条（原生滚动条已隐藏，这一条是多余的）
if (!c.includes('.uis-ptrack{display:none')) {
  c = c.replace(`.uis-ptrack{position:absolute;`, `.uis-ptrack{display:none!important;position:absolute;`)
}

// 页签条的两个按钮文案缩短，给页签腾地
c = c.replace(`}, '＋ 新建页面'),`, `}, '＋ 页面'),`)
c = c.replace(`}, '＋ 新建弹窗'),`, `}, '＋ 弹窗'),`)

// 当前页签滚到中间，避免停在边缘被裁
c = c.replace(`el.scrollIntoView({ inline: 'nearest', block: 'nearest' })`, `el.scrollIntoView({ inline: 'center', block: 'nearest' })`)

fs.writeFileSync(p, c, 'utf8')
console.log('pagetab v2 ok')
