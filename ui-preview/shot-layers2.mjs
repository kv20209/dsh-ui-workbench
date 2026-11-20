import fs from 'node:fs'
import http from 'node:http'
const BASE = 'http://127.0.0.1:60661'
const cookie = JSON.parse(fs.readFileSync('ui-preview/auth-cookie.json', 'utf8'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const getJSON = (p) => new Promise((res, rej) => http.get('http://127.0.0.1:9422' + p, (r) => { let d = ''; r.on('data', (c) => (d += c)); r.on('end', () => { try { res(JSON.parse(d)) } catch (e) { rej(e) } }) }).on('error', rej))
const tab = (await getJSON('/json/list')).filter((t) => t.type === 'page')[0]
const ws = new WebSocket(tab.webSocketDebuggerUrl)
let id = 0
const pend = new Map()
const send = (m, p) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method: m, params: p || {} })) })
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result); pend.delete(m.id) } }
await new Promise((r) => (ws.readyState === 1 ? r() : ws.addEventListener('open', r)))
await send('Network.enable'); await send('Page.enable'); await send('Runtime.enable')
await send('Network.setCookie', { name: cookie.name, value: cookie.value, domain: '127.0.0.1', path: '/' })
await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
const ev = async (x) => (await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true })).result?.value
const mouse = async (x, y, mods) => { for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1, modifiers: mods || 0 }); await sleep(350) }
const center = async (sel, nth) => ev(`(function(){var a=document.querySelectorAll(${JSON.stringify(sel)});var e=a[${nth || 0}];if(!e)return null;var r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`)
await send('Page.navigate', { url: BASE }); await sleep(2500)
await ev(`localStorage.removeItem('dsh-ui-studio:doc:v1')`); await send('Page.reload'); await sleep(2500)
await ev(`(function(){var b=[].slice.call(document.querySelectorAll('button')).filter(function(x){return x.textContent.trim()==='UI 工作台'})[0];if(b)b.click()})()`)
await sleep(1200)
const tabBox = await ev(`(function(){var t=[].slice.call(document.querySelectorAll('.uis-tab')).filter(function(x){return x.textContent.trim()==='图层'})[0];var r=t.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`)
await mouse(tabBox.x, tabBox.y)
const a = await center('[data-lay-el]', 0)
const b = await center('[data-lay-el]', 1)
await mouse(a.x, a.y); await mouse(b.x, b.y, 8)
console.log('multi:', await ev(`document.querySelectorAll('[data-lay-el].msel').length`))
console.log('bindDisabled:', await ev(`(function(){var e=document.querySelector('[data-lay-act="bind"]');return e?e.disabled:null})()`))
const bindBox = await center('[data-lay-act="bind"]')
if (bindBox) await mouse(bindBox.x, bindBox.y)
await sleep(600)
const probe = await ev(`(function(){var kid=document.querySelectorAll('.uis-lgx.txt');var g=document.querySelectorAll('[data-lay-grp]');var dz=document.querySelector('.uis-dropzone');return {grp:g.length,kidBtns:kid.length,kidText:kid[0]?kid[0].textContent:null,dzTop:dz?Math.round(dz.getBoundingClientRect().top):null}})()`)
console.log('after bind', probe)
fs.writeFileSync('ui-preview/shots/66-v11-layers-detach.png', Buffer.from((await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true })).data, 'base64'))
const r2 = await ev(`(function(){var e=document.querySelector('.uis-left');var r=e.getBoundingClientRect();return {x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height)}})()`)
const sc = await send('Page.captureScreenshot', { format: 'png', clip: { x: r2.x, y: r2.y, width: r2.w, height: r2.h, scale: 1 }, captureBeyondViewport: true })
fs.writeFileSync('ui-preview/shots/66b-v11-layers-panel.png', Buffer.from(sc.data, 'base64'))
console.log('saved 66/66b')
ws.close(); process.exit(0)
