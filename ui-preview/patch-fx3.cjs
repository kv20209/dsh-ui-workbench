const fs=require('fs')
const p='plugin/client.js'
let c=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n')
// FxCanvas：应用 scl / spread
if(!c.includes('var sclF =')){
  c=c.replace(`    var o = {`,'var sclF =')
  c=c.replace(`        size: Math.max(1, fx.size || 3),`,`        size: Math.max(1, (fx.size || 3) * ((fx.scl || 100) / 100)),`)
}
if(!c.includes('spreadF')){
  c=c.replace(`      var W = w || 900`, `      var W = w || 900
      var spreadF = 1 + ((fx.spread == null ? 50 : fx.spread) / 100) * 0.6`)
}
fs.writeFileSync(p,c,'utf8')
console.log('fx draw params')
