import fs from "node:fs"
const p = "test-drag.mjs"
let s = fs.readFileSync(p, "utf8").replace('await send("Runtime.enable")', 'await send("Runtime.enable")\nawait send("Emulation.setDeviceMetricsOverride", { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false })')
fs.writeFileSync(p, s, "utf8")
console.log("metrics added")
