import fs from "node:fs"
let s = fs.readFileSync("shoot-cr06.mjs", "utf8")
s = s.replace("width: 1302", "width: 1600").replace("height: 1202", "height: 1150").replace("x: 0, y: 0, width: 1302", "x: 0, y: 0, width: 1600")
s = s.replace("cr06-plan.html", "cr06b-pages-modal.html").replace("36-cr06-plan.png", "37-cr06b-pages-modal.png")
fs.writeFileSync("shoot-cr06b.mjs", s, "utf8")
console.log("shoot-cr06b ready")
