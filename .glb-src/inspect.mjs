// Dump GLB structure: meshes, materials, accessor bounds, textures.
import { readFileSync } from "node:fs";
for (const f of process.argv.slice(2)) {
  const b = readFileSync(f);
  const len = b.readUInt32LE(12);
  const j = JSON.parse(b.subarray(20, 20 + len).toString());
  console.log("==", f, "ext:", j.extensionsUsed);
  console.log(" nodes:", j.nodes.map((n) => `${n.name}${n.mesh !== undefined ? `[m${n.mesh}]` : ""}${n.children ? `{${n.children}}` : ""} s=${n.scale ?? ""} t=${n.translation ?? ""} r=${n.rotation ?? ""}`).join(" | "));
  j.meshes.forEach((m, i) =>
    m.primitives.forEach((p) => {
      const a = j.accessors[p.attributes.POSITION];
      console.log(`  mesh${i} ${m.name} mat=${p.material} n=${a.count} min=${a.min} max=${a.max}`);
    })
  );
  (j.materials ?? []).forEach((m, i) => console.log(`  mat${i} ${m.name} color=${m.pbrMetallicRoughness?.baseColorFactor} tex=${m.pbrMetallicRoughness?.baseColorTexture?.index} emis=${m.emissiveFactor}`));
  console.log("  images:", (j.images ?? []).map((im) => `${im.name ?? ""}:${im.mimeType}`).join(", "));
}
