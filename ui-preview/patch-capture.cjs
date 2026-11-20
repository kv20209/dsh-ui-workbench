const fs=require('fs')
const p='C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n')
// 两处 event.preventDefault();event.stopPropagation() 之后补指针捕获
const a=`          event.preventDefault()
          event.stopPropagation()
          window.addEventListener('pointermove', onMove)
          window.addEventListener('pointerup', onUp)
          return`
const b=`          event.preventDefault()
          event.stopPropagation()
          try { if (event.currentTarget && event.pointerId != null) event.currentTarget.setPointerCapture(event.pointerId) } catch (errCap) {}
          window.addEventListener('pointermove', onMove)
          window.addEventListener('pointerup', onUp)
          return`
const a2=`        event.preventDefault()
        event.stopPropagation()
        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerup', onUp)
      }`
const b2=`        event.preventDefault()
        event.stopPropagation()
        try { if (event.currentTarget && event.pointerId != null) event.currentTarget.setPointerCapture(event.pointerId) } catch (errCap) {}
        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerup', onUp)
      }`
if(!c.includes(a)) throw new Error('kid branch missing')
if(!c.includes(a2)) throw new Error('main branch missing')
c=c.replace(a,b).replace(a2,b2)
fs.writeFileSync(p,c,'utf8'); console.log('pointer capture added')
