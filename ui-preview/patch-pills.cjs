const fs=require('fs')
const p='C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n')
c=c.replace(`                item[0],
                ' ',
                h('em', null, item[1] + ' × ' + item[2]),`,`                h('em', null, item[1] + ' × ' + item[2]),`)
c=c.replace(`              onClick: function () {
                    setPill(i)
                    setCanvasSize(item[1], item[2], 'canvas' + i)`,`              title: item[0] + ' ' + item[1] + ' × ' + item[2],
              onClick: function () {
                    setPill(i)
                    setCanvasSize(item[1], item[2], 'canvas' + i)`)
fs.writeFileSync(p,c,'utf8'); console.log('pills shortened')
