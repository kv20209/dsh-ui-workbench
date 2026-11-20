const fs=require('fs')
const p='C:/Users/Administrator/Documents/deepseek-harness/default-workspace/dsh-ui-studio/plugin/client.js'
let c=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n')
const anchor="h('div', { className: 'sub' }, '双击 index.html 即可在浏览器打开；不联网、不依赖任何库。'),"
if(!c.includes(anchor)) throw new Error('anchor missing')
if(!c.includes('自动新建一个文件夹')) {
  c=c.replace(anchor, anchor+"\n            h('div', { className: 'sub', style: { marginTop: '6px', color: '#9fd0ff' } }, '会在该目录里新建文件夹「' + (exp.sub || autoSubFolder()) + '」，全部文件都放进去，不会散落到目录外。'),")
  fs.writeFileSync(p,c,'utf8'); console.log('hint added')
} else console.log('hint exists')
