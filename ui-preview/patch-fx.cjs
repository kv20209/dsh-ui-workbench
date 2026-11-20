const fs=require('fs')
const p='plugin/client.js'
let c=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n')
// 特效面板：加缩放/展开两条滑杆；删掉底部说明段
if(!c.includes("'特效缩放'")){
  const anchor=`h('div',{className:'uis-note'},'特效在背景之上、元素之下，不占图层数；上限 120 粒子。再点一次选中的特效即可关闭。导出时会一起内联进 index.html。')`
  const rep=`slider('缩放', fxGet.scl == null ? 100 : fxGet.scl, 50, 200, function (v) { fxPatch({ scl: v }, 'fxscl') }),
            slider('展开', fxGet.spread == null ? 50 : fxGet.spread, 0, 100, function (v) { fxPatch({ spread: v }, 'fxspread') })`
  if(c.includes(anchor)) c=c.replace(anchor, rep)
  else {
    // 兜底：在“浓度”滑杆后插入
    c=c.replace(`slider('浓度',`, rep + `\n            slider('浓度',`)
    c=c.replace(/h\('div',\{className:'uis-note'\},'特效在背景之上[^']*'\)/,'null')
  }
}
fs.writeFileSync(p,c,'utf8');console.log('fx sliders')
