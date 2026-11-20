import fs from "node:fs"
const s = fs.readFileSync("docs/boundary-v1.0.md", "utf8").split(/\r?\n/)
console.log(s.slice(68, 84).map((l, i) => (69 + i) + ": " + l).join("\n"))
