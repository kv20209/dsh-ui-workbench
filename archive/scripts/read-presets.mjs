import fs from 'node:fs'
const L = fs.readFileSync('plugin/client.js', 'utf8').split('\n')
const show = (a, b, tag) => {
  console.log('==== ' + tag)
  for (let i = a - 1; i < b; i++) console.log((i + 1) + ': ' + L[i])
}
show(514, 566, 'presets')
show(3286, 3320, 'addElement preset branch')
