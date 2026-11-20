import fs from 'node:fs'
const s = fs.readFileSync('plugin/client.js', 'utf8')
const needles = ["成整体", "绑定", "bindSel", "makeGroup", "groupIds", "kind: 'group'", "multiRef"]
for (const k of needles) {
  let i = -1, c = 0
  while ((i = s.indexOf(k, i + 1)) > 0 && c < 4) {
    console.log('==', k, i)
    console.log(s.slice(i - 200, i + 200).replace(/\n/g, ' | '))
    c++
  }
}
