import fs from "node:fs"
const P = "plugin/client.js"
let s = fs.readFileSync(P, "utf8")
const lines = s.split("\n")
const hits = []
lines.forEach((l, i) => { if (l.trim() === "var add =") hits.push(i) })
lines.forEach((l, i) => { if (l.includes("var add = event.target.closest")) hits.push(i) })
console.log("stray:", lines.map((l,i)=>[i,l.trim()]).filter(([i,l])=>l==="var add =").map(([i])=>i))
const out = lines.filter((l) => l.trim() !== "var add =")
fs.writeFileSync(P, out.join("\n"), "utf8")
console.log("removed", lines.length - out.length, "line(s)")
