import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { test } from "node:test";
import { SECTIONS } from "../components/home/hub-data.ts";

// Verifica o HTML entregue ao visitante, sem servidor nem dependência de WebGL.
const html = readFileSync(new URL("../.next/server/app/index.html", import.meta.url), "utf8");
const menu = html.match(/<nav class="hub__menu"[\s\S]*?<\/nav>/)?.[0];

test("menu mantém ordem, acentos, links reais e Blog desativado no HTML inicial", () => {
  assert.deepEqual(SECTIONS.map(({ label }) => label), ["Portfólio", "Sobre", "Contato", "Serviços", "Blog"]);
  assert.ok(menu);
  assert.equal((menu.match(/<a /g) ?? []).length, 4);
  let previous = -1;
  for (const { id, label, href } of SECTIONS) {
    const position = menu.indexOf(label);
    assert.ok(position > previous, label);
    previous = position;
    if (id === "blog") {
      assert.equal(href, undefined);
      assert.match(menu, /<span class="hub-item hub-item--off" aria-disabled="true">/);
    } else {
      assert.equal(href, `#${id}`);
      assert.ok(menu.includes(`href="${href}"`));
      assert.ok(html.includes(`<section id="${id}"`));
    }
  }
  assert.match(html, /href="\/portfolio"/);
});

test("logo e cena SVG chegam sem canvas, modelos, áudio ou JavaScript", () => {
  assert.match(html, /href="\/" class="hub__logo" aria-label="Made by Felipe - inicio"/);
  assert.ok(existsSync(new URL("../public/logo-mbf-oval.png", import.meta.url)));
  assert.match(html, /class="psx-phone"/);
  assert.match(html, /class="psx-camera"/);
  assert.doesNotMatch(html, /<canvas|<audio|\.glb|hub-canvas/);
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(ids.length, new Set(ids).size, "IDs SVG e âncoras são únicos");
  for (const [, target] of html.matchAll(/url\(#([^\)]+)\)/g)) {
    assert.ok(ids.includes(target), `gradiente/filtro ${target} existe`);
  }
});

test("player anuncia dois controles visuais e inicia sem movimento antes de hidratar", () => {
  assert.match(html, /data-moving="false"/);
  assert.match(html, /aria-label="Player visual" aria-describedby="player-description"/);
  assert.match(html, /Controles visuais\. Não há áudio\./);
  assert.match(html, /aria-label="Animação desativada pela preferência de movimento reduzido"/);
  assert.match(html, /aria-label="Ativar som \(controle visual, sem áudio\)" aria-pressed="false"/);
});
