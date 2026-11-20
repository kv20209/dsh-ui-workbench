import fs from 'node:fs'
const s = fs.readFileSync('plugin/client.js', 'utf8')
for (const k of ["LEFT.comp", "comp:", "我的预设", "presetPanelHtml"]) {
  let i = -1, c = 0
  while ((i = s.indexOf(k, i + 1)) > 0 && c < 3) {
    console.log('==', k, i)
    console.log(s.slice(i - 80, i + 260).replace(/\n/g, ' ⏎ '))
    c++
  }
}
