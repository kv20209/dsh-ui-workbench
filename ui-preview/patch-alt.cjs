const fs=require('fs')
const p='C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n')
const oldMove = `          var snapX = snapValues(box.x, box.w, d.w, others, 'x')
          var snapY = snapValues(box.y, box.h, d.h, others, 'y')
          if (snapX.value != null) box.x = snapX.value
          if (snapY.value != null) box.y = snapY.value
          setGuide({ v: snapX.line, hz: snapY.line })`
const newMove = `          if (event.altKey) {
            setGuide(null) // 按住 Alt 拖动 = 临时关闭吸附，避免元素被拉走
          } else {
            var snapX = snapValues(box.x, box.w, d.w, others, 'x')
            var snapY = snapValues(box.y, box.h, d.h, others, 'y')
            if (snapX.value != null) box.x = snapX.value
            if (snapY.value != null) box.y = snapY.value
            setGuide({ v: snapX.line, hz: snapY.line })
          }`
const oldRes = `          var sx2 = snapValues(box.x, box.w, d.w, others, 'x')
          var sy2 = snapValues(box.y, box.h, d.h, others, 'y')
          if (g.dir.indexOf('e') < 0 && sx2.value != null) box.x = sx2.value
          if (g.dir.indexOf('s') < 0 && sy2.value != null) box.y = sy2.value
          setGuide({ v: sx2.line, hz: sy2.line })`
const newRes = `          if (event.altKey) {
            setGuide(null)
          } else {
            var sx2 = snapValues(box.x, box.w, d.w, others, 'x')
            var sy2 = snapValues(box.y, box.h, d.h, others, 'y')
            if (g.dir.indexOf('e') < 0 && sx2.value != null) box.x = sx2.value
            if (g.dir.indexOf('s') < 0 && sy2.value != null) box.y = sy2.value
            setGuide({ v: sx2.line, hz: sy2.line })
          }`
if(!c.includes(oldMove)) throw new Error('move block missing')
if(!c.includes(oldRes)) throw new Error('resize block missing')
c=c.replace(oldMove,newMove).replace(oldRes,newRes)
fs.writeFileSync(p,c,'utf8')
const pk='C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/package.json'
let j=fs.readFileSync(pk,'utf8').replace('"version": "1.2.5"','"version": "1.2.6"'); fs.writeFileSync(pk,j,'utf8')
console.log('alt-nosnap + 1.2.6')
