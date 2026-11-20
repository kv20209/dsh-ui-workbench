import fs from "node:fs"
const cookie = JSON.parse(fs.readFileSync("auth-cookie.json", "utf8"))
const t = (await (await fetch("http://127.0.0.1:9422/json/list")).json()).find((x) => x.type === "page")
const ws = new WebSocket(t.webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener("open", r))
let id = 0
const pend = new Map()
ws.addEventListener("message", (ev) => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) } })
const send = (method, params) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params: params || {} })) })
await send("Network.enable")
await send("Network.setCookie", { name: cookie.name, value: cookie.value, domain: "127.0.0.1", path: "/" })
await send("Page.enable")
await send("Emulation.setDeviceMetricsOverride", { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })
await send("Page.navigate", { url: "http://127.0.0.1:56118/?t=" + Date.now() })
await new Promise((r) => setTimeout(r, 4000))
const ev = async (js) => (await send("Runtime.evaluate", { expression: js, returnByValue: true, awaitPromise: true })).result?.result?.value
console.log("openPanel", await ev(`(() => { const b = Array.from(document.querySelectorAll('button')).find(e => (e.textContent||'').trim() === 'UI 工作台'); if (!b) return 'no-btn'; b.click(); return 'ok' })()`))
await new Promise((r) => setTimeout(r, 2500))
console.log("pick", await ev(`(() => {
  const el = document.querySelector('.uis-el');
  if (!el) return 'no-el';
  const r = el.getBoundingClientRect();
  const opt = { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
  el.dispatchEvent(new PointerEvent('pointerdown', opt));
  el.dispatchEvent(new PointerEvent('pointerup', opt));
  el.dispatchEvent(new MouseEvent('click', opt));
  return 'clicked ' + Math.round(r.width) + 'x' + Math.round(r.height);
})()`))
await new Promise((r) => setTimeout(r, 800))
console.log("hasLinkCard", await ev(`document.body.innerText.includes('点击跳转')`))
console.log("seg", await ev(`(() => { const b = Array.from(document.querySelectorAll('button')).find(e => (e.textContent||'').trim() === '切画布'); if (!b) return 'no-seg'; b.click(); return 'ok' })()`))
await new Promise((r) => setTimeout(r, 700))
console.log("hasTriggers", await ev(`document.body.innerText.includes('点满 N 次再跳')`))
console.log("hasAutoRow", await ev(`document.body.innerText.includes('本页自动跳转')`))
const shot = await send("Page.captureScreenshot", { format: "png" })
fs.writeFileSync("shots/38-v11-conditions.png", Buffer.from(shot.result.data, "base64"))
console.log("saved 38-v11-conditions.png")
ws.close()
