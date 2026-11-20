import fs from 'node:fs'
const src = fs.readFileSync('ui-preview/probe-cat-save3.mjs', 'utf8')
const F = 'ui-preview/probe-cat-save4.mjs'
const tail = `
console.log('fill', await ev(\`(function(){var i=document.querySelector('.uis-ask-i');if(!i)return 0;var d=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;d.call(i,'顶部工具条');i.dispatchEvent(new Event('input',{bubbles:true}));return 1})()\`))
await sleep(200)
console.log('okClick', await ev(\`(function(){var b=document.querySelector('.uis-ask-b.pri');if(!b)return 0;b.click();return 1})()\`))
await sleep(700)
console.log('cats', await ev(\`(function(){return [].slice.call(document.querySelectorAll('[data-cat-act="put"]')).map(function(x){return x.textContent.trim().slice(0,24)})})()\`))
console.log('toast4', await ev(\`(function(){var n=document.querySelector('.uis-toast');return n?n.textContent.trim():''})()\`))
const els0 = await ev(\`document.querySelectorAll('.uis-el').length\`)
console.log('els before put', els0)
console.log('newPage', await ev(\`(function(){var a=[].slice.call(document.querySelectorAll('.uis-pagetab.add'));var b=a.filter(function(x){return x.textContent.indexOf('新建页面')>=0})[0]||a[0];if(!b)return 0;b.click();return 1})()\`))
await sleep(800)
console.log('els new page', await ev(\`document.querySelectorAll('.uis-el').length\`))
console.log('putClick', await ev(\`(function(){var b=document.querySelector('[data-cat-act="put"]');if(!b)return 0;b.click();return 1})()\`))
await sleep(900)
console.log('els after put', await ev(\`document.querySelectorAll('.uis-el').length\`))
await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true }).then((r) => {
  fs.writeFileSync('ui-preview/shots/58-v11-my-cats.png', Buffer.from(r.result.data, 'base64'))
})
console.log('saved 58-v11-my-cats.png')
try { ws.close() } catch (e) {}
process.exit(0)
`
if (!src.includes('saved 58-v11-my-cats.png')) {
  const marker = "try { ws.close() } catch (e) {}"
  const out = src.replace(marker, tail.trim() + '\n')
  fs.writeFileSync(F, out, 'utf8')
  console.log('written', F)
} else {
  console.log('already')
}
