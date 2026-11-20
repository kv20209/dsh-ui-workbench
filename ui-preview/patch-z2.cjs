const fs=require('fs')
const p='plugin/client.js'
let c=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n')
// A) 缩放锚点跟随鼠标
c=c.replace(`          var base = scaleRef.current || 1
          var next = Math.min(3, Math.max(0.2, base * (ev.deltaY < 0 ? 1.08 : 1 / 1.08)))
          next = Math.round(next * 100) / 100
          setZoom(next)`,
`          var base = scaleRef.current || 1
          var next = Math.min(3, Math.max(0.2, base * (ev.deltaY < 0 ? 1.08 : 1 / 1.08)))
          next = Math.round(next * 100) / 100
          if (next === base) return
          var boxEl = box.querySelector('.uis-canvasbox')
          if (boxEl) {
            var r = boxEl.getBoundingClientRect()
            var k = 1 - next / base
            setPan({
              x: panRef.current.x + (ev.clientX - r.left) * k,
              y: panRef.current.y + (ev.clientY - r.top) * k,
            })
          }
          setZoom(next)`)
// B) 双击空白 = 适应窗口并居中
if(!c.includes("wrapRef.current.addEventListener('dblclick'")){
  c=c.replace(`        window.addEventListener('keydown', onKeyDown)`,`        var onDbl = function (ev) {
          if (ev.target && ev.target.closest && ev.target.closest('.uis-el')) return
          setZoom(null)
          setPan({ x: 0, y: 0 })
        }
        box.addEventListener('dblclick', onDbl)
        window.addEventListener('keydown', onKeyDown)`)
  c=c.replace(`          box.removeEventListener('pointerdown', onDown)`,`          box.removeEventListener('pointerdown', onDown)
          box.removeEventListener('dblclick', onDbl)`)
}
// C) 特效新增参数：缩放 scl / 展开 spread
c=c.replace(`{name,count:72,speed:60,size:3,color:'#7aa2ff',op:60,follow:true,burst:false}`,
`{name,count:72,speed:60,size:3,color:'#7aa2ff',op:60,follow:true,burst:false,scl:100,spread:50}`)
// D) 更多预设
c=c.replace(`['sparkle','星光闪烁']`,`['sparkle','星光闪烁'],['firework','烟花'],['snowmix','雨夹雪'],['ribbon','彩带'],['pulse','光晕脉冲'],['liquid','液体流动'],['galaxy','星系漩涡']`)
fs.writeFileSync(p,c,'utf8');console.log('zoom anchor + dblclick + fx params/presets')
