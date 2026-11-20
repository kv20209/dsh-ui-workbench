const fs=require('fs')
const p='plugin/client.js'
let c=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n')
c=c.replace(`      React.useEffect(function () {
        if (zoom == null) return
        scaleRef.current = zoom
        setScaleValue(zoom)
      }, [zoom])`,`      React.useEffect(function () {
        if (zoom == null) {
          var b = wrapRef.current
          if (b) {
            var w = b.clientWidth - 56
            var hh = b.clientHeight - 56
            var n = Math.min(w / WA, hh / HA, 1)
            if (n > 0.2) { scaleRef.current = Math.round(n * 100) / 100; setScaleValue(scaleRef.current) }
          }
          return
        }
        scaleRef.current = zoom
        setScaleValue(zoom)
      }, [zoom])`)
fs.writeFileSync(p,c,'utf8')
let j=fs.readFileSync('plugin/package.json','utf8').replace('"version": "1.0.4"','"version": "1.0.5"');fs.writeFileSync('plugin/package.json',j,'utf8')
c=fs.readFileSync(p,'utf8').replace('dsh-ui-studio 1.0.4','dsh-ui-studio 1.0.5');fs.writeFileSync(p,c,'utf8')
console.log('fit fix + 1.0.5')
