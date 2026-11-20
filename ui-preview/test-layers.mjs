import fs from "node:fs"

const cookie = JSON.parse(fs.readFileSync("auth-cookie.json", "utf8"))
const CDP = "http://127.0.0.1:9422"
const targets = await (await fetch(CDP + "/json/list")).json()
const page = targets.find((t) => t.type === "page")
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((res) => ws.addEventListener("open", res))
let seq = 0
const pending = new Map()
ws.addEventListener("message", (ev) => {
  const m = JSON.parse(ev.data)
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) }
})
const send = (method, params) =>
  new Promise((res) => { const id = ++seq; pending.set(id, res); ws.send(JSON.stringify({ id, method, params: params || {} })) })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const ev = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true })
  if (r.result?.exceptionDetails) return "ERR " + JSON.stringify(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text)
  return r.result?.result?.value
}

await send("Runtime.enable")
const out = {}

// 1) 点第二行 → 选中
out.select = await ev(`(() => {
  const rows = document.querySelectorAll('.uis-lrow')
  rows[1].click()
  return rows.length
})()`)
await sleep(600)
out.afterSelect = await ev(`(() => JSON.stringify({
  selBox: !!document.querySelector('.uis-selbox'),
  rightTitle: (document.querySelector('.uis-rhead, .uis-rtitle') || {}).textContent || null,
  selRow: (document.querySelector('.uis-lrow.on') || {}).textContent || null,
}))()`)

// 2) 点眼睛 → 画布出现 is-hidden
out.eye = await ev(`(() => {
  const row = document.querySelector('.uis-lrow.on')
  const eye = row.querySelector('[data-lay-act="eye"]')
  eye.click()
  return 'ok'
})()`)
await sleep(600)
out.hidden = await ev(`document.querySelectorAll('.uis-el.is-hidden').length`)

// 3) 锁
out.lock = await ev(`(() => {
  const row = document.querySelector('.uis-lrow.on')
  const lk = row.querySelector('[data-lay-act="lock"]')
  lk.click()
  return 'ok'
})()`)
await sleep(600)
out.locked = await ev(`document.querySelectorAll('.uis-el.is-locked').length`)

// 4) 面板宽度 / 行数
out.rows = await ev(`document.querySelectorAll('.uis-lrow').length`)
const shot = await send("Page.captureScreenshot", { format: "png" })
fs.writeFileSync("shots/40-v11-layer-ops.png", Buffer.from(shot.result.data, "base64"))
console.log(JSON.stringify(out, null, 1))
ws.close()
