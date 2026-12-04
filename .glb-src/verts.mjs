// Print front-facing vertices (z > zmin) of mesh 0 with their UVs, and save the texture.
import { readFileSync, writeFileSync } from "node:fs";
const [f, meshIdx = "0", zmin = "0.1"] = process.argv.slice(2);
const b = readFileSync(f);
const len = b.readUInt32LE(12);
const j = JSON.parse(b.subarray(20, 20 + len).toString());
const bin = b.subarray(20 + len + 8);
const acc = (i) => {
  const a = j.accessors[i];
  const v = j.bufferViews[a.bufferView];
  const n = { VEC3: 3, VEC2: 2 }[a.type];
  return Array.from({ length: a.count }, (_, k) => Array.from({ length: n }, (_, c) => bin.readFloatLE((v.byteOffset ?? 0) + (a.byteOffset ?? 0) + (k * (v.byteStride ?? n * 4)) + c * 4)));
};
const p = j.meshes[+meshIdx].primitives[0];
const pos = acc(p.attributes.POSITION);
const uv = acc(p.attributes.TEXCOORD_0);
const groups = new Map();
pos.forEach((q, i) => {
  if (q[2] < +zmin) return;
  const key = uv[i].map((x) => x.toFixed(3)).join(",");
  (groups.get(key) ?? groups.set(key, []).get(key)).push(q.map((x) => x.toFixed(3)).join(","));
});
for (const [k, v] of groups) console.log("uv", k, "->", [...new Set(v)].join(" | "));
const img = j.images[0];
const bv = j.bufferViews[img.bufferView];
for (const [i, img] of j.images.entries()) {
  const bv = j.bufferViews[img.bufferView];
  writeFileSync(".glb-src/" + f.split("/").pop().replace(".glb", `-${i}.png`), bin.subarray(bv.byteOffset ?? 0, (bv.byteOffset ?? 0) + bv.byteLength));
}
// screen-region users anywhere on the mesh
pos.forEach((q, i) => {
  const [u, v] = uv[i];
  if (u > 0.045 && u < 0.482 && v > 0.045 && v < 0.365 && q[2] < 0.15) console.log("REGION-ELSEWHERE", q, uv[i]);
});
if (false) writeFileSync("", bin.subarray(bv.byteOffset ?? 0, (bv.byteOffset ?? 0) + bv.byteLength));
