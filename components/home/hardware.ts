import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type Uniform<T> = { value: T };

/**
 * Tela: textura clara com varredura e cintilação. `nudge` (opcional) desloca a
 * imagem dentro do vidro quando o mouse se move, como profundidade atrás do vidro.
 */
export function screenMaterial(texture: THREE.Texture, time: Uniform<number>, nudge?: Uniform<THREE.Vector2>) {
  const material = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.uniforms.uNudge = nudge ?? { value: new THREE.Vector2() };
    shader.fragmentShader = shader.fragmentShader.replace("void main() {", "uniform float uTime;\nuniform vec2 uNudge;\nvoid main() {")
      .replace("#include <map_fragment>", `vec4 sampledDiffuseColor = texture2D(map, vMapUv + uNudge * 0.014);
        diffuseColor *= sampledDiffuseColor;
        float scan = sin(vMapUv.y * 768.0 + uTime * 16.0);
        float flicker = sin(uTime * 31.0) * sin(uTime * 17.0);
        float ink = 1.0 - step(0.45, dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)));
        diffuseColor.rgb *= 0.985 + scan * 0.008 + flicker * 0.007 + length(uNudge) * 0.04;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * (1.0 + sin(uTime * 1.6) * 0.6), ink * 0.08);`);
  };
  material.customProgramCacheKey = () => "mbf-screen-motion";
  return material;
}

export function blackCasing() {
  return new THREE.MeshStandardMaterial({ color: "#202020", roughness: 0.86, metalness: 0 });
}

function box(size: [number, number, number], position: [number, number, number]) {
  return new THREE.BoxGeometry(...size).translate(...position);
}

/** LEDs do rack: uma malha, um programa; cada LED pisca no próprio ritmo (atributo aBlink). */
function rackLeds(time: Uniform<number>) {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 12; i++) {
    const geometry = box([0.005, 0.005, 0.003], [0.136, 0.07 + i * 0.077, 0.164]);
    const count = geometry.getAttribute("position").count;
    const color = new THREE.Color(i % 3 ? "#686868" : "#bc0319");
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: count }, () => [color.r, color.g, color.b]).flat(), 3));
    geometry.setAttribute("aBlink", new THREE.Float32BufferAttribute(Array.from({ length: count }, () => [1.1 + i * 0.37, i]).flat(), 2));
    parts.push(geometry);
  }
  const geometry = mergeGeometries(parts)!;
  parts.forEach((part) => part.dispose());
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.vertexShader = shader.vertexShader.replace("void main() {", "attribute vec2 aBlink;\nuniform float uTime;\nvarying float vOn;\nvoid main() {\n  vOn = 0.25 + 0.75 * step(0.15, sin(uTime * aBlink.x + aBlink.y));");
    shader.fragmentShader = shader.fragmentShader.replace("void main() {", "varying float vOn;\nvoid main() {")
      .replace("#include <opaque_fragment>", "outgoingLight *= vOn;\n#include <opaque_fragment>");
  };
  material.customProgramCacheKey = () => "mbf-rack-leds";
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "rack-leds";
  return mesh;
}

/** Peças em escala unitária, com a base no chão e a frente em +Z. Geometria estática fundida por material. */
export function hardware(kind: "panel" | "rack", texture: THREE.Texture, time: Uniform<number> = { value: 0 }, nudge?: Uniform<THREE.Vector2>) {
  const group = new THREE.Group();
  const casing = blackCasing();
  const add = (name: string, geometry: THREE.BufferGeometry, material: THREE.Material) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    group.add(mesh);
  };
  if (kind === "panel") {
    add("panel-case", box([1, 0.57, 0.035], [0, 0.285, 0]), casing);
    add("panel-screen", new THREE.PlaneGeometry(0.88, 0.45).translate(0, 0.285, 0.018), screenMaterial(texture, time, nudge));
  } else {
    const graphite = new THREE.MeshStandardMaterial({ color: "#2b2b2b", roughness: 0.8 });
    const slot = new THREE.MeshStandardMaterial({ color: "#1a1a1a", roughness: 1 });
    const units: THREE.BufferGeometry[] = [];
    const vents: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 12; i++) {
      const y = 0.07 + i * 0.077;
      units.push(box([0.31, 0.066, 0.012], [0, y, 0.156]));
      for (let vent = 0; vent < 3; vent++) vents.push(box([0.21, 0.003, 0.002], [-0.016, y - 0.014 + vent * 0.012, 0.163]));
    }
    vents.push(box([0.014, 0.98, 0.018], [-0.166, 0.5, 0.16]), box([0.014, 0.98, 0.018], [0.166, 0.5, 0.16]));
    add("rack-case", box([0.36, 1, 0.3], [0, 0.5, 0]), casing);
    add("rack-units", mergeGeometries(units)!, graphite);
    add("rack-vents", mergeGeometries(vents)!, slot);
    [...units, ...vents].forEach((part) => part.dispose());
    group.add(rackLeds(time));
  }
  const materials = new Set<THREE.Material>([casing]);
  const geometries: THREE.BufferGeometry[] = [];
  group.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    materials.add(child.material);
    geometries.push(child.geometry);
  });
  return { object: group, dispose: () => {
    materials.forEach((material) => material.dispose());
    geometries.forEach((geometry) => geometry.dispose());
  } };
}

/**
 * Funde as malhas de um modelo que dividem o mesmo material (uma chamada de desenho
 * por material). Malhas com grupos (tela do CRT) ou atributos incompatíveis ficam como estão.
 */
export function mergeByMaterial(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  const inverse = root.matrixWorld.clone().invert();
  const buckets = new Map<THREE.Material, THREE.Mesh[]>();
  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh) || Array.isArray(child.material) || child.geometry.groups.length) return;
    const list = buckets.get(child.material) ?? [];
    list.push(child);
    buckets.set(child.material, list);
  });
  const created: THREE.BufferGeometry[] = [];
  for (const [material, meshes] of buckets) {
    if (meshes.length < 2) continue;
    const parts = meshes.map((mesh) => {
      const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      return geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld));
    });
    const keys = (g: THREE.BufferGeometry) => Object.keys(g.attributes).sort().join();
    const interleaved = parts.some((g) => Object.values(g.attributes).some((a) => (a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute));
    const merged = !interleaved && parts.every((g) => keys(g) === keys(parts[0])) ? mergeGeometries(parts) : null;
    parts.forEach((g) => g.dispose());
    if (!merged) continue;
    meshes.forEach((mesh) => mesh.removeFromParent());
    const mesh = new THREE.Mesh(merged, material);
    mesh.name = `${meshes[0].name}-merged`;
    root.add(mesh);
    created.push(merged);
  }
  return created;
}
