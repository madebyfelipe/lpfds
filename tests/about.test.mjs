import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { AUTO_SPIN, FOLLOW, aboutCopy, coverCrop, followRotation } from "../components/about/about-data.ts";
import { SECTIONS } from "../components/home/hub-data.ts";
import { NAV } from "../components/site/nav-items.ts";

test("Sobre tem o mesmo destino no menu, no rack e na navegação interna", () => {
  assert.equal(SECTIONS.find((section) => section.id === "sobre").href, "/sobre");
  for (const locale of ["pt", "en"]) assert(NAV[locale].some((item) => item.href === "/sobre"));
  assert(existsSync(new URL("../app/sobre/page.tsx", import.meta.url)));
  assert(existsSync(new URL("../public/avatar-foto.jpg", import.meta.url)));
});

test("objeto segue o cursor dentro dos limites e volta ao centro", () => {
  assert.deepEqual(followRotation(0, 0), { y: 0, x: -0 });
  assert.equal(followRotation(1, 0).y, FOLLOW.yaw);
  assert.equal(followRotation(-5, 0).y, -FOLLOW.yaw);
  assert.equal(followRotation(0, 1).x, -FOLLOW.pitch);
  assert.equal(followRotation(0, -9).x, FOLLOW.pitch);
  // A foto nunca fica de lado: menos de 90° em qualquer eixo.
  assert(FOLLOW.yaw < Math.PI / 2 && FOLLOW.pitch < Math.PI / 2);
  assert(AUTO_SPIN > 0 && AUTO_SPIN < 0.2);
});

test("recorte cover preenche o plano sem distorcer e fica centralizado", () => {
  for (const [image, plane] of [[1, 1.37], [1.5, 1], [0.75, 1.37], [2, 2]]) {
    const { repeat, offset } = coverCrop(image, plane);
    assert(repeat.every((n) => n > 0 && n <= 1));
    assert(Math.abs((repeat[0] / repeat[1]) * image - plane) < 1e-9, "proporção do plano");
    assert(Math.abs(offset[0] * 2 + repeat[0] - 1) < 1e-9 && Math.abs(offset[1] * 2 + repeat[1] - 1) < 1e-9);
  }
});

test("CRT do Sobre mantém Screen separada, UV, frente +Z e escala em metros", () => {
  const glb = readFileSync(new URL("../public/models/crt-about.glb", import.meta.url));
  const model = JSON.parse(glb.toString("utf8", 20, 20 + glb.readUInt32LE(12)));
  assert.equal(model.scenes.length, 1);
  assert.equal(model.nodes.length, 2);
  const bounds = {};
  for (const name of ["Casing", "Screen"]) {
    const node = model.nodes.find((node) => node.name === name);
    assert(node, name);
    const primitive = model.meshes[node.mesh].primitives[0];
    assert(model.accessors[primitive.attributes.TEXCOORD_0].count > 0);
    const position = model.accessors[primitive.attributes.POSITION];
    assert.equal(position.componentType, 5122);
    assert.equal(position.normalized, true);
    bounds[name] = [position.min, position.max].map((point) => point.map((value, axis) =>
      value / 32767 * node.scale[axis] + node.translation[axis]));
  }
  const [bodyMin, bodyMax] = bounds.Casing;
  const [screenMin, screenMax] = bounds.Screen;
  assert(Math.abs(bodyMin[1]) < 1e-5);
  assert(Math.abs(bodyMax[1] - .45) < 1e-5);
  for (const axis of [0, 1]) {
    assert(screenMin[axis] > bodyMin[axis] && screenMax[axis] < bodyMax[axis]);
  }
  assert(screenMin[2] > 0, "tela voltada para +Z");
  assert(screenMax[2] - screenMin[2] < .04, "curvatura rasa do tubo");
  assert(model.extensionsUsed.includes("EXT_meshopt_compression"));
  assert(model.images.every((image) => image.mimeType === "image/webp"));
  assert.equal(model.samplers[0].magFilter, 9728, "textura sem suavização");
});

test("copy fala do profissional: sem agência, estúdio, preço, depoimento ou empresa", () => {
  const copy = aboutCopy();
  assert.equal(copy.length, 3);
  for (const line of copy) assert(!/estúdio|agência|R\$|depoimento|prêmio|garant|V4/i.test(line));
});
