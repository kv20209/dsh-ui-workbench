import fs from 'node:fs'
const p = 'plugin/client.js'
let s = fs.readFileSync(p, 'utf8')

function must(x) {
  const n = s.split(x).length - 1
  if (n !== 1) throw new Error('anchor count ' + n + ': ' + x.slice(0, 70))
}

const a1 = "      '  var hit={};',\n"
must(a1)
const b1 =
  a1 +
  "      '  var seen={};',\n" +
  "      '  function replayAnim(root){',\n" +
  "      '    if(!root||!root.querySelectorAll)return;',\n" +
  "      '    var els=root.querySelectorAll(\".uis-el\");',\n" +
  "      '    for(var i=0;i<els.length;i++){',\n" +
  "      '      var el=els[i];',\n" +
  "      '      var nm=el.style.animationName;',\n" +
  "      '      if(!nm||nm===\"none\")continue;',\n" +
  "      '      try{var as=el.getAnimations();for(var j=0;j<as.length;j++){as[j].cancel();as[j].play()}}catch(_){ }',\n" +
  "      '    }',\n" +
  "      '  }',\n"
s = s.replace(a1, b1)

const a2 = "      '    if(!sec)return;',\n"
must(a2)
s = s.replace(a2, a2 + "      '    if(seen[id]){replayAnim(sec)}else{seen[id]=1}',\n")

const a3 =
  '      \'    var cv=sec.querySelector(".uis-canvas");\',\n' +
  '      \'    if(cv){var cl=cv.cloneNode(true);cl.style.margin="0";cl.style.position="relative";box.appendChild(cl);}\',\n'
must(a3)
s = s.replace(
  a3,
  '      \'    var cv=sec.querySelector(".uis-canvas");\',\n' +
    '      \'    if(cv){replayAnim(cv)}\',\n' +
    '      \'    if(cv){var cl=cv.cloneNode(true);cl.style.margin="0";cl.style.position="relative";box.appendChild(cl);}\',\n',
)

fs.writeFileSync(p, s)
console.log('ok', s.length)
