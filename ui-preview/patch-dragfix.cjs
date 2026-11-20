const fs=require('fs')
const p='C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n')
const oldBlock = `        var host = null
        d.els.forEach(function (e) {
          if (e.id === moved.id || e.kind !== 'container') return
          var cx = moved.x + moved.w / 2
          var cy = moved.y + moved.h / 2
          if (cx > e.x && cx < e.x + e.w && cy > e.y && cy < e.y + e.h) host = e
        })
        var wasIn = moved.parent || null
        var next = d.els.map(function (e) {
          return e.id === moved.id ? Object.assign({}, e, { parent: host ? host.id : null }) : e
        })
        if (host) next = layoutIn(next, host.id)
        if (wasIn && wasIn !== (host && host.id)) next = layoutIn(next, wasIn)
        setDoc(Object.assign({}, d, { els: next }))
        setDirty(true)`
const newBlock = `        // 拖到容器上方不再自动「收养」：避免元素被容器排版规则拉走（用户反馈的形状乱跑）。
        // 想放进容器请在「图层」里把元素拖到容器行上，或用容器自己的排版按钮。
        var wasIn = moved.parent || null
        if (wasIn) {
          var nextL = d.els.map(function (e) {
            return e.id === moved.id ? Object.assign({}, e, { parent: null }) : e
          })
          nextL = layoutIn(nextL, wasIn)
          setDoc(Object.assign({}, d, { els: nextL }))
        } else {
          setDoc(Object.assign({}, d, {}))
        }
        setDirty(true)`
if(!c.includes(oldBlock)) throw new Error('block not found')
c=c.replace(oldBlock,newBlock)
fs.writeFileSync(p,c,'utf8')
console.log('auto-adopt disabled')
