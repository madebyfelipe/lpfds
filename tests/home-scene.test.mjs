import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { test } from "node:test";
import * as THREE from "three";
import { CABLES, ENTRY, OBJECTS, SECTIONS } from "../components/home/hub-data.ts";
import { screenGeometry } from "../components/home/screen-geometry.ts";
import { blackCasing, hardware, screenMaterial } from "../components/home/hardware.ts";
import { dropOffset, easeInOutCubic, ENTER_DOLLY, ENTER_NAVIGATE, MOBILE_CABLE_COUNT, spring, STAGGER } from "../components/home/motion.ts";

test("entrada com stagger, quique leve e duração menor no mobile", () => {
  assert.equal(STAGGER, 0.08);
  assert(dropOffset(0, 0, false) > 3);
  assert.equal(dropOffset(0, 0, false), dropOffset(STAGGER, 1, false));
  assert(dropOffset(0.5, 0, false) < 0);
  assert(Math.abs(dropOffset(0.65, 0, false)) < 1e-10);
  assert(Math.abs(dropOffset(0.38, 0, true)) < 1e-10);
  assert(Math.abs(dropOffset(3, OBJECTS.length - 1, false)) < 1e-10);
  assert(dropOffset(0.4, 6, true) < dropOffset(0.4, 6, false));
});

test("toda seção com destino tem um aparelho de entrada da própria seção", () => {
  assert.equal(SECTIONS.find((section) => section.id === "portfolio").href, "/portfolio");
  for (const section of SECTIONS.filter((item) => item.href)) {
    const item = OBJECTS.find((object) => object.id === ENTRY[section.id]);
    assert(item, `${section.id}: sem aparelho de entrada`);
    assert.equal(item.section, section.id);
  }
  // A página só troca depois que a câmera chegou na tela.
  assert(ENTER_NAVIGATE >= ENTER_DOLLY * 1000);
});

test("mola assenta no alvo com respiro e a curva de entrada vai de 0 a 1", () => {
  const state = { x: 0, v: 0 };
  let peak = 0;
  for (let i = 0; i < 240; i++) peak = Math.max(peak, spring(state, 1, 1 / 60, 38, 9));
  assert(peak > 1 && peak < 1.25, "pequeno overshoot");
  assert(Math.abs(state.x - 1) < 1e-3);
  assert(Number.isFinite(spring({ x: 0, v: 0 }, 1, 5)), "dt grande é limitado");
  assert.equal(easeInOutCubic(-1), 0);
  assert.equal(easeInOutCubic(0.5), 0.5);
  assert.equal(easeInOutCubic(2), 1);
});

test("cabos ligados a aparelhos existentes, com 32 fios também no mobile", () => {
  assert.equal(MOBILE_CABLE_COUNT, 32);
  for (const cable of CABLES) assert(OBJECTS.some((item) => item.id === cable.objectId));
  const mobile = CABLES.slice(0, MOBILE_CABLE_COUNT);
  for (const id of ["rack", "wide", "keyboard", "console", "top-front"])
    assert(mobile.some((cable) => cable.objectId === id));
});

test("telas e LEDs usam o mesmo relógio pausável sem alterar a textura original", () => {
  const time = { value: 0 };
  const texture = new THREE.Texture();
  const screen = screenMaterial(texture, time);
  const shader = { uniforms: {}, fragmentShader: "void main() {\n#include <map_fragment>\n}" };
  screen.onBeforeCompile(shader, null);
  assert.equal(shader.uniforms.uTime, time);
  assert(shader.fragmentShader.includes("vMapUv.y * 768.0"));
  assert.equal(screen.map, texture);
  const rack = hardware("rack", texture, time);
  // Os 12 LEDs são uma malha só; o ritmo de cada um viaja no atributo aBlink.
  const leds = rack.object.getObjectByName("rack-leds");
  const source = { uniforms: {}, vertexShader: "void main() {", fragmentShader: "void main() {\n#include <opaque_fragment>\n}" };
  leds.material.onBeforeCompile(source, null);
  assert.equal(source.uniforms.uTime, time);
  const blink = leds.geometry.getAttribute("aBlink");
  assert.equal(new Set(Array.from({ length: blink.count }, (_, i) => blink.getX(i))).size, 12);
  rack.dispose(); screen.dispose(); texture.dispose();
});

test("a pilha tem três níveis, recursos locais e só um cabo vermelho", () => {
  const monitors = OBJECTS.filter((item) => item.section === "portfolio" && item.id !== "tower");
  assert.equal(monitors.filter((item) => item.position[1] === 0 && item.id !== "wide").length, 4);
  assert.equal(monitors.filter((item) => item.position[1] > 0 && item.position[1] < 2).length, 2);
  assert.equal(monitors.filter((item) => item.position[1] >= 2).length, 2);
  assert.equal(CABLES.length, 32);
  assert.equal(new Set(CABLES.map((cable) => cable.points[0].join())).size, CABLES.length);
  assert.equal(new Set(CABLES.map((cable) => cable.points[1].join())).size, CABLES.length);
  assert.equal(CABLES.filter((cable) => cable.tone === "red").length, 1);
  for (const cable of CABLES) {
    assert(cable.points[0][1] >= 10);
    assert(cable.radius <= 0.01);
    assert(cable.points.flat().every(Number.isFinite));
  }
  for (const item of OBJECTS) {
    if (item.model.startsWith("/")) assert(existsSync(new URL("../public" + item.model, import.meta.url)));
    else assert(["panel", "rack"].includes(item.model));
    assert(SECTIONS.some((section) => section.id === item.section));
  }
  for (const name of ["teclado", "reel-to-reel", "typewriter"]) {
    assert(!OBJECTS.some((item) => item.model === `/models/${name}.glb`));
    assert(!existsSync(new URL(`../public/models/${name}.glb`, import.meta.url)));
  }
});

test("carcaças pretas sem atlas, painel fino e rack com fendas e LEDs pequenos", () => {
  const casing = blackCasing();
  assert.equal(casing.color.getHexString(), "202020");
  assert.equal(casing.map, null);
  assert.equal(casing.emissive.getHex(), 0);
  casing.dispose();
  const texture = new THREE.Texture();
  const panel = hardware("panel", texture);
  const rack = hardware("rack", texture);
  const size = new THREE.Box3().setFromObject(panel.object).getSize(new THREE.Vector3());
  assert(size.z < size.x * 0.04);
  const screen = panel.object.getObjectByName("panel-screen");
  assert.equal(screen.material.map, texture);
  assert.equal(screen.material.toneMapped, false);
  assert.equal(OBJECTS.find((item) => item.id === "wide").model, "panel");
  assert.equal(OBJECTS.find((item) => item.id === "rack").model, "rack");
  // Rack fundido por material: carcaça, gavetas, fendas e LEDs = 4 chamadas de desenho.
  assert.equal(rack.object.children.length, 4);
  const vents = rack.object.getObjectByName("rack-vents").geometry;
  assert.equal(vents.getAttribute("position").count, (36 + 2) * 24);
  const leds = rack.object.getObjectByName("rack-leds");
  assert(leds.material.isMeshBasicMaterial);
  const ledSize = new THREE.Box3().setFromBufferAttribute(leds.geometry.getAttribute("position")).getSize(new THREE.Vector3());
  assert(ledSize.x <= 0.005 + 1e-6, `LED com ${ledSize.x}`);
  panel.dispose();
  rack.dispose();
  texture.dispose();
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
