import fs from "node:fs"
const p = "cr06b-pages-modal.html"
let s = fs.readFileSync(p, "utf8")
const rep = (a, b) => { if (!s.includes(a)) throw new Error("missing " + a); s = s.replace(a, b) }
rep(".tabbar{position:absolute;", ".tabbar{position:absolute;z-index:6;")
rep(".shadow{position:absolute;", ".shadow{position:absolute;z-index:3;")
rep(".modal{position:absolute;", ".modal{position:absolute;z-index:7;")
rep(".call{position:absolute;", ".call{position:absolute;z-index:9;")
rep(".dot{position:absolute;", ".dot{position:absolute;z-index:10;")
fs.writeFileSync(p, s, "utf8")
console.log("z-index fixed")
