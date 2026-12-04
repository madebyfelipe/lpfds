import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { test } from "node:test";
import * as THREE from "three";
import { CABLES, OBJECTS, SECTIONS } from "../components/home/hub-data.ts";
import { screenGeometry } from "../components/home/screen-geometry.ts";

test("a pilha tem três níveis, recursos locais e só um cabo vermelho", () => {
  const monitors = OBJECTS.filter((item) => item.section === "portfolio" && item.id !== "tower");
  assert.equal(monitors.filter((item) => item.position[1] === 0 && item.id !== "wide").length, 4);
  assert.equal(monitors.filter((item) => item.position[1] > 0 && item.position[1] < 2).length, 2);
  assert.equal(monitors.filter((item) => item.position[1] >= 2).length, 2);
  assert.equal(CABLES.length, 26);
  assert.equal(CABLES.filter((cable) => cable.tone === "red").length, 1);
  for (const cable of CABLES) {
    assert(cable.points[0][1] >= 10);
    assert(cable.radius <= 0.015);
    assert(cable.points.flat().every(Number.isFinite));
  }
  for (const item of OBJECTS) {
    assert(existsSync(new URL("../public" + item.model, import.meta.url)));
    assert(SECTIONS.some((section) => section.id === item.section));
  }
  for (const name of ["teclado", "reel-to-reel", "typewriter"]) {
    assert(!OBJECTS.some((item) => item.model === `/models/${name}.glb`));
    assert(!existsSync(new URL(`../public/models/${name}.glb`, import.meta.url)));
  }
});

// Usa os três GLBs reais: uma mudança de atlas não pode pintar a carcaça com a logo.
for (const file of ["gato-crt", "gato-crt-stickers", "gato-crt-cable"]) {
  test(`vidro separado da carcaça em ${file}`, () => {
    const buffer = readFileSync(new URL(`../public/models/${file}.glb`, import.meta.url));
    const length = buffer.readUInt32LE(12);
    const gltf = JSON.parse(buffer.subarray(20, 20 + length));
    const bin = buffer.subarray(28 + length);
    const monitor = gltf.nodes.find((node) => node.name === "crt_monitor");
    const primitive = gltf.meshes[monitor.mesh].primitives[0];
    const attribute = (index, width) => {
      const accessor = gltf.accessors[index];
      const view = gltf.bufferViews[accessor.bufferView];
      assert.equal(accessor.componentType, 5126);
      const values = new Float32Array(accessor.count * width);
      for (let i = 0; i < accessor.count; i++) {
        for (let j = 0; j < width; j++) {
          values[i * width + j] = bin.readFloatLE((view.byteOffset ?? 0) + (accessor.byteOffset ?? 0) + i * (view.byteStride ?? width * 4) + j * 4);
        }
      }
      return new THREE.BufferAttribute(values, width);
    };
    const source = new THREE.BufferGeometry();
    source.setAttribute("position", attribute(primitive.attributes.POSITION, 3));
    source.setAttribute("uv", attribute(primitive.attributes.TEXCOORD_0, 2));
    if (primitive.indices !== undefined) {
      const accessor = gltf.accessors[primitive.indices];
      const view = gltf.bufferViews[accessor.bufferView];
      assert.equal(accessor.componentType, 5123);
      source.setIndex(Array.from({ length: accessor.count }, (_, i) =>
        bin.readUInt16LE((view.byteOffset ?? 0) + (accessor.byteOffset ?? 0) + i * 2)));
    }
    const originalUV = source.getAttribute("uv").array.slice();
    const geometry = screenGeometry(source);
    const uv = geometry.getAttribute("uv");
    const pos = geometry.getAttribute("position");
    const glass = geometry.groups.filter((group) => group.materialIndex === 1);
    assert(glass.length > 0);
    assert(geometry.groups.some((group) => group.materialIndex === 0));
    assert.equal(geometry.groups.reduce((count, group) => count + group.count, 0), pos.count);
    for (const group of glass) {
      for (let i = group.start; i < group.start + group.count; i++) {
        assert(pos.getZ(i) > 0.15, "o vidro deve estar na frente");
        assert(pos.getY(i) > 0.18 && pos.getY(i) < 0.51);
        assert(uv.getX(i) >= -0.02 && uv.getX(i) <= 1.02);
        assert(uv.getY(i) >= -0.02 && uv.getY(i) <= 1.02);
      }
    }
    assert.deepEqual(source.getAttribute("uv").array, originalUV);
    source.dispose();
    geometry.dispose();
  });
}
