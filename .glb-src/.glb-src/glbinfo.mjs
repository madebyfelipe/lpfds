// Lista nós, malhas (bbox) e materiais de .glb. Uso: node glbinfo.mjs a.glb b.glb
import fs from "node:fs";
const r = (v) => v?.map((x) => +x.toFixed(2));
for (const f of process.argv.slice(2)) {
  const b = fs.readFileSync(f);
  const len = b.readUInt32LE(12);
  const j = JSON.parse(b.subarray(20, 20 + len).toString());
  const acc = j.accessors || [];
  console.log("==", f, b.length, "bytes ext:", j.extensionsUsed);
  for (const n of j.nodes || []) console.log("  node", n.name, n.mesh, "r", r(n.rotation), "s", r(n.scale), "t", r(n.translation), "ch", n.children);
  for (const m of j.meshes || [])
    for (const p of m.primitives) {
      const a = acc[p.attributes.POSITION];
      console.log("  mesh", m.name, "mat", j.materials?.[p.material]?.name, "min", r(a.min), "max", r(a.max), "n", a.count);
    }
  for (const m of j.materials || []) console.log("  mat", m.name, JSON.stringify(m.pbrMetallicRoughness), JSON.stringify(m.extensions || {}));
}
