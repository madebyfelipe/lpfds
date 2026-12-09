import * as THREE from "three";

/** Separa só os triângulos do vidro no atlas Gato, sem pintar a carcaça. */
export function screenGeometry(source: THREE.BufferGeometry): THREE.BufferGeometry {
  const geometry = source.index ? source.toNonIndexed() : source.clone();
  const uv = geometry.getAttribute("uv");
  geometry.clearGroups();
  let start = 0;
  let previous = -1;
  for (let i = 0; i < uv.count; i += 3) {
    const screen = [i, i + 1, i + 2].every((v) =>
      uv.getX(v) >= 0.02 && uv.getX(v) <= 0.505 && uv.getY(v) >= 0.02 && uv.getY(v) <= 0.385
    );
    const material = screen ? 1 : 0;
    if (previous !== material) {
      if (previous !== -1) geometry.addGroup(start, i - start, previous);
      start = i;
      previous = material;
    }
    if (screen) {
      for (let v = i; v < i + 3; v++) {
        uv.setXY(v, (uv.getX(v) - 0.025) / 0.478, 1 - (uv.getY(v) - 0.022) / 0.359);
      }
    }
  }
  geometry.addGroup(start, uv.count - start, previous);
  return geometry;
}
