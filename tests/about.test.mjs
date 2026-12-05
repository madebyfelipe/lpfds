import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import * as THREE from "three";
import { STATIONS, cameraPose, dragRotation } from "../components/about/about-data.ts";
import { SECTIONS } from "../components/home/hub-data.ts";
import { NAV } from "../components/site/nav-items.ts";

test("Sobre tem o mesmo destino no menu, no rack e na navegação interna", () => {
  assert.equal(SECTIONS.find((section) => section.id === "sobre").href, "/sobre");
  for (const locale of ["pt", "en"]) assert(NAV[locale].some((item) => item.href === "/sobre"));
  assert(existsSync(new URL("../app/sobre/page.tsx", import.meta.url)));
});

test("quatro aparelhos locais, destinos únicos e copy provisória sem alegações inventadas", () => {
  assert.deepEqual(STATIONS.map((station) => station.label), ["Quem sou", "Como trabalho", "Ferramentas", "Contato"]);
  assert.equal(new Set(STATIONS.map((station) => station.id)).size, 4);
  assert.equal(new Set(STATIONS.map((station) => station.model)).size, 4);
  for (const station of STATIONS) {
    assert(!/\b(site|cliente|prêmio|premio|depoimento)\b|\d/i.test(station.body));
    assert(station.body.length < 220);
    assert(station.position.every(Number.isFinite));
    if (station.model !== "panel") assert(existsSync(new URL(`../public${station.model}`, import.meta.url)));
  }
});

test("câmera sobe na entrada, recua na saída e fica estática com reduced-motion", () => {
  for (const mobile of [false, true]) {
    const start = cameraPose(0, 0, mobile, false);
    const middle = cameraPose(0.8, 0, mobile, false);
    const settled = cameraPose(1.6, 0, mobile, false);
    assert(start.y < middle.y && middle.y < settled.y);
    assert(start.z > middle.z && middle.z > settled.z);
    assert(cameraPose(2, 1, mobile, false).z > settled.z);
    assert.deepEqual(cameraPose(0, 1, mobile, true), cameraPose(10, 0, mobile, true));
    assert.deepEqual(cameraPose(-1, -1, mobile, false), start);
    assert.deepEqual(cameraPose(10, 2, mobile, false), cameraPose(2, 1, mobile, false));
  }
});

test("aparelhos e suas janelas cabem no enquadramento desktop sem invadir o menu", () => {
  for (const [width, height] of [[955, 720], [710, 620]]) {
    const pose = cameraPose(2, 0, false, false);
    const camera = new THREE.PerspectiveCamera(30, width / height, 0.1, 80);
    camera.position.set(0, pose.y, pose.z);
    camera.lookAt(0, 1.65, 0);
    camera.updateMatrixWorld();
    for (const station of STATIONS) {
      const anchor = new THREE.Vector3(station.position[0], station.position[1] - 0.16, station.position[2]).project(camera);
      const x = (anchor.x / 2 + 0.5) * width;
      const y = (-anchor.y / 2 + 0.5) * height;
      assert(x - 140 > 0 && x + 140 < width, `${station.id}: janela dentro da cena`);
      assert(y - 250 > 0 && y + 60 < height, `${station.id}: janela e botão sem corte`);
    }
  }
});

test("avatar mobile cabe em 390×844 e o arrasto não vira a imagem de costas", () => {
  const width = 390;
  const height = 844 * 0.54;
  const pose = cameraPose(2, 0, true, true);
  const camera = new THREE.PerspectiveCamera(30, width / height, 0.1, 80);
  camera.position.set(0, pose.y, pose.z);
  camera.lookAt(0, 1.95, 0);
  camera.updateMatrixWorld();
  for (const point of [[-1.25, 1.2, 0], [1.25, 3.7, 0]]) {
    const projected = new THREE.Vector3(...point).project(camera);
    assert(Math.abs(projected.x) < 1 && Math.abs(projected.y) < 1);
  }
  assert.equal(dragRotation(0, 50), 0.4);
  assert.equal(dragRotation(0.4, -50), 0);
  assert.equal(dragRotation(0, 10000), 0.8);
  assert.equal(dragRotation(0, -10000), -0.8);
});
