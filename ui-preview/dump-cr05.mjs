import fs from "node:fs"
const s = fs.readFileSync("cr05-layers.html", "utf8")
console.log("bytes", s.length)
console.log(s.slice(0, 5200))
