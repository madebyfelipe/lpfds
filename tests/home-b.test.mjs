import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { test } from "node:test";
import { BufferAttribute, BufferGeometry, Box3, Vector3 } from "three";
import { CABLES, OBJECTS, SECTIONS } from "../components/home/hub-data.ts";
import { monitorScreenGeometry } from "../components/home/crt-screen.ts";

test("as quatro seções têm destino real e objetos; Blog fica desligado", () => {
  const home = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");
  const enabled = SECTIONS.filter((section) => section.href);
  assert.equal(enabled.length, 4);
  assert.equal(SECTIONS.find((section) => section.id === "blog").href, undefined);
  assert.equal(new Set(OBJECTS.map((object) => object.id)).size, OBJECTS.length);
  for (const section of enabled) {
    assert.equal(section.href, "#" + section.id);
    assert.ok(home.includes('id="' + section.id + '"'), section.id);
    assert.ok(OBJECTS.some((object) => object.section === section.id), section.id);
  }
  for (const object of OBJECTS) {
    if (object.model) assert.ok(existsSync(new URL("../public" + object.model, import.meta.url)), object.model);
  }
  assert.ok(OBJECTS.filter((object) => object.kind === "crt").length >= 7);
  assert.ok(OBJECTS.some((object) => object.kind === "crt" && object.position[1] > 2));
});

test("32 cabos finitos descem do alto até os aparelhos", () => {
  assert.equal(CABLES.length, 32);
  for (const cable of CABLES) {
    assert.ok(cable.radius > 0 && cable.radius < 0.04);
    assert.ok(cable.points[0][1] > 8);
    assert.ok(cable.points.at(-1)[1] < 4.1);
    assert.ok(cable.points.flat().every(Number.isFinite));
    for (let i = 1; i < cable.points.length; i++) assert.ok(cable.points[i][1] < cable.points[i - 1][1]);
  }
});

// Lê os accessors do GLB Gato real, sem navegador, GPU ou imagens decodificadas.
function crtGeometry() {
  const buffer = readFileSync(new URL("../public/models/gato-crt.glb", import.meta.url));
  const length = buffer.readUInt32LE(12);
  const gltf = JSON.parse(buffer.subarray(20, 20 + length).toString());
  const primitive = gltf.meshes[0].primitives[0];
  const geometry = new BufferGeometry();
  const components = { SCALAR: 1, VEC2: 2, VEC3: 3 };
  const arrays = { 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
  function attribute(index) {
    const accessor = gltf.accessors[index];
    const view = gltf.bufferViews[accessor.bufferView];
    assert.equal(view.byteStride, undefined);
    const ArrayType = arrays[accessor.componentType];
    const itemSize = components[accessor.type];
    const offset = buffer.byteOffset + 28 + length + (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
    return new BufferAttribute(new ArrayType(buffer.buffer, offset, accessor.count * itemSize).slice(), itemSize);
  }
  geometry.setAttribute("position", attribute(primitive.attributes.POSITION));
  geometry.setAttribute("normal", attribute(primitive.attributes.NORMAL));
  geometry.setAttribute("uv", attribute(primitive.attributes.TEXCOORD_0));
  if (primitive.indices !== undefined) geometry.setIndex(attribute(primitive.indices));
  return geometry;
}

test("o recorte da tela preserva o vidro curvo e cobre a frente do CRT real", () => {
  const source = crtGeometry();
  const original = source.getAttribute("position").array.slice();
  const screen = monitorScreenGeometry(source);
  const positions = screen.getAttribute("position");
  assert.ok(positions.count >= 12);
  const box = new Box3().setFromBufferAttribute(positions);
  const size = box.getSize(new Vector3());
  assert.ok(size.x > 0.35 && size.x < 0.45, "largura do vidro");
  assert.ok(size.y > 0.25 && size.y < 0.33, "altura do vidro");
  assert.ok(size.z > 0.015 && size.z < 0.05, "curvatura preservada");
  assert.ok(box.min.y > 0.18 && box.max.y < 0.51, "sem cobrir moldura ou botões");
  assert.deepEqual(source.getAttribute("position").array, original, "a malha compartilhada não muda");
  source.dispose();
  screen.dispose();
});
