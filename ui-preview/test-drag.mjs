import fs from "node:fs"

const cookie = JSON.parse(fs.readFileSync("auth-cookie.json", "utf8"))
const CDP = "http://127.0.0.1:9422"
const targets = await (await fetch(CDP + "/json/list")).json()
let page = targets.find((t) => t.type === "page")
if (!page) page = await (await fetch(CDP + "/json/new?about:blank", { method: "PUT" })).json()
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((res) => ws.addEventListener("open", res))
let seq = 0
const pending = new Map()
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data)
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) }
})
const send = (method, params) =>
  new Promise((res) => { const id = ++seq; pending.set(id, res); ws.send(JSON.stringify({ id, method, params: params || {} })) })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const ev = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true })
  if (r.result?.exceptionDetails) return "ERR " + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text)
  return r.result?.result?.value
}

await send("Page.enable")
await send("Runtime.enable")
await send("Network.enable")
await send("Emulation.setDeviceMetricsOverride", { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send("Network.setCookie", { name: cookie.name, value: cookie.value, domain: "127.0.0.1", path: "/", httpOnly: true, sameSite: "Lax" })
await send("Page.navigate", { url: "http://127.0.0.1:56118/?t=" + Date.now() })
await sleep(5200)
const opened = await ev(`(() => { const b = Array.from(document.querySelectorAll('button')).find(e => (e.textContent||'').trim()==='UI 工作台'); if (b) b.click(); return !!b })()`)
await sleep(2500)
const layerTab = await ev(`(() => { const l = Array.from(document.querySelectorAll('.uis-tab')).find(e => (e.textContent||'').trim()==='图层'); if (l) l.click(); return !!l })()`)
await sleep(900)

const before = await ev(`(() => JSON.stringify({
  elems: document.querySelectorAll('.uis-lrow').length,
  pages: document.querySelectorAll('.uis-pagetab').length,
  others: Array.from(document.querySelectorAll('.uis-lpage.other')).map(e => e.textContent.trim()),
}))()`)

// 新建第二页（页面栏尾部按钮）
const add = await ev(`(() => {
  const b = Array.from(document.querySelectorAll('.uis-pagetab-add, div, button')).find(e => (e.textContent||'').trim() === '＋ 新建页面')
  if (!b) return 'no-add'
  b.click(); return 'clicked'
})()`)
await sleep(900)
const afterAdd = await ev(`(() => JSON.stringify({ pages: document.querySelectorAll('.uis-pagetab').length, tabs: Array.from(document.querySelectorAll('.uis-pagetab')).map(e=>e.textContent.trim()) }))()`)

// 回第一页 → 图层 → 拖第一行到「其他页面」
await ev(`(() => { const t = document.querySelectorAll('.uis-pagetab'); if (t[0]) t[0].click(); return t.length })()`)
await sleep(700)
await ev(`(() => { const l = Array.from(document.querySelectorAll('.uis-tab')).find(e => (e.textContent||'').trim()==='图层'); if (l) l.click(); return !!l })()`)
await sleep(800)

const dragged = await ev(`(() => {
  const row = document.querySelector('.uis-lrow')
  const tgt = document.querySelector('.uis-lpage.other')
  if (!row || !tgt) return 'no-node'
  const name = row.querySelector('.uis-lname').textContent
  const dt = new DataTransfer()
  const fire = (n, t) => n.dispatchEvent(new DragEvent(t, { bubbles: true, cancelable: true, dataTransfer: dt }))
  fire(row, 'dragstart'); fire(tgt, 'dragover'); fire(tgt, 'drop')
  return name
})()`)
await sleep(1100)

const after = await ev(`(() => JSON.stringify({
  elems: document.querySelectorAll('.uis-lrow').length,
  other: Array.from(document.querySelectorAll('.uis-lpage.other')).map(e => e.textContent.trim()),
  toast: (document.querySelector('.uis-tip, .uis-toast') || {}).textContent || null,
}))()`)
const shot = await send("Page.captureScreenshot", { format: "png" })
fs.writeFileSync("shots/41-v11-layer-drag.png", Buffer.from(shot.result.data, "base64"))
console.log(JSON.stringify({ opened, layerTab, before, add, afterAdd, dragged, after }, null, 1))
ws.close()
