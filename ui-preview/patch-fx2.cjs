const fs=require('fs')
let c=fs.readFileSync('client.js','utf8').replace(/\r\n/g,'\n')
// 用与现有 slider 一致的签名重写两条；补逗号；删说明段
c=c.replace(`            slider('缩放', fxGet.scl == null ? 100 : fxGet.scl, 50, 200, function (v) { fxPatch({ scl: v }, 'fxscl') }),
            slider('展开', fxGet.spread == null ? 50 : fxGet.spread, 0, 100, function (v) { fxPatch({ spread: v }, 'fxspread') })
            slider('浓度', fx.op == null ? 60 : fx.op, 10, 100, 1, function (v) { docPatch({ fx: Object.assign({}, fx, { op: v }) }, 'fxop') }, '%'),`,
`            slider('特效缩放', fx.scl == null ? 100 : fx.scl, 50, 200, 1, function (v) { docPatch({ fx: Object.assign({}, fx, { scl: v }) }, 'fxscl') }, '%'),
            slider('展开', fx.spread == null ? 50 : fx.spread, 0, 100, 1, function (v) { docPatch({ fx: Object.assign({}, fx, { spread: v }) }, 'fxspread') }, '%'),
            slider('浓度', fx.op == null ? 60 : fx.op, 10, 100, 1, function (v) { docPatch({ fx: Object.assign({}, fx, { op: v }) }, 'fxop') }, '%'),`)
c=c.replace(`            h('div', { className: 'uis-note' }, '特效在背景之上、元素之下，不占图层数；上限 120 粒子。再点一次选中的特效即可关闭。导出时会一起内联进 index.html。'),
`,'')
fs.writeFileSync('client.js',c,'utf8');console.log('fixed')
