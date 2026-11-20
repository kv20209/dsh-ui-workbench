const fs=require('fs')
const p='plugin/client.js'
let c=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n')
const anchor=`        box.addEventListener('wheel', onWheel, { passive: false })
        return function () { box.removeEventListener('wheel', onWheel) }
      }, [])`
if(!c.includes('spacePan')){
  c=c.replace(anchor,`        box.addEventListener('wheel', onWheel, { passive: false })
        var spaceDown = false
        var pan = null
        var isField = function (t) {
          var n = t && t.tagName ? String(t.tagName).toLowerCase() : ''
          return n === 'input' || n === 'textarea' || (t && t.isContentEditable)
        }
        var onKeyDown = function (ev) {
          if (ev.code === 'Space' && !isField(ev.target)) { spaceDown = true; box.classList.add('space-pan') }
        }
        var onKeyUp = function (ev) {
          if (ev.code === 'Space') { spaceDown = false; if (!pan) box.classList.remove('space-pan') }
        }
        var onDown = function (ev) {
          var mid = ev.button === 1
          if (!(spaceDown || mid)) return
          if (ev.target && ev.target.closest && ev.target.closest('.uis-el')) return
          ev.preventDefault()
          pan = { x: ev.clientX, y: ev.clientY, l: box.scrollLeft, t: box.scrollTop }
          box.classList.add('space-pan')
        }
        var onMove = function (ev) {
          if (!pan) return
          box.scrollLeft = pan.l - (ev.clientX - pan.x)
          box.scrollTop = pan.t - (ev.clientY - pan.y)
        }
        var onUp = function () {
          if (!pan) return
          pan = null
          if (!spaceDown) box.classList.remove('space-pan')
        }
        window.addEventListener('keydown', onKeyDown)
        window.addEventListener('keyup', onKeyUp)
        box.addEventListener('pointerdown', onDown)
        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerup', onUp)
        return function () {
          box.removeEventListener('wheel', onWheel)
          window.removeEventListener('keydown', onKeyDown)
          window.removeEventListener('keyup', onKeyUp)
          box.removeEventListener('pointerdown', onDown)
          window.removeEventListener('pointermove', onMove)
          window.removeEventListener('pointerup', onUp)
        }
      }, [])`)
  fs.writeFileSync(p,c,'utf8')
}
let j=fs.readFileSync('plugin/package.json','utf8').replace('"version": "1.0.5"','"version": "1.0.6"');fs.writeFileSync('plugin/package.json',j,'utf8')
c=fs.readFileSync(p,'utf8').replace('dsh-ui-studio 1.0.5','dsh-ui-studio 1.0.6');fs.writeFileSync(p,c,'utf8')
console.log('space pan + 1.0.6')
