const fs=require('fs')
const p='plugin/client.js'
let c=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n')
c=c.replace(`          if (ev.target && ev.target.closest && ev.target.closest('.uis-el')) return`,
`          if (!spaceDown && ev.target && ev.target.closest && ev.target.closest('.uis-el')) return`)
fs.writeFileSync(p,c,'utf8');console.log('allow pan over elements when space held')
