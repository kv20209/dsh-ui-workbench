import fs from "node:fs"
const s = fs.readFileSync("mockups.html", "utf8")
console.log(s.slice(0, 2600))
