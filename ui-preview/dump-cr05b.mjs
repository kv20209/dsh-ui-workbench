import fs from "node:fs"
const s = fs.readFileSync("cr05-layers.html", "utf8")
console.log(s.slice(5200))
