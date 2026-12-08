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

test("copy só com o que existe: sem número inventado, preço ou depoimento", () => {
  const copy = aboutCopy(["Marca", "Landing Page"]);
  assert.equal(copy.length, 3);
  assert.match(copy[1], /marca e landing page/);
  for (const line of copy) assert(!/\d|R\$|depoimento|prêmio|garant/i.test(line));
  assert.match(readFileSync(new URL("../components/about/about-data.ts", import.meta.url), "utf8"), /TODO\(copy\)/);
});
