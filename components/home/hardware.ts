import * as THREE from "three";

export function screenMaterial(texture: THREE.Texture, time: { value: number }) {
  const material = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.fragmentShader = shader.fragmentShader.replace("void main() {", "uniform float uTime;\nvoid main() {")
      .replace("#include <map_fragment>", `#include <map_fragment>
        float scan = sin(vMapUv.y * 768.0 + uTime * 16.0);
        float flicker = sin(uTime * 31.0) * sin(uTime * 17.0);
        float logo = step(diffuseColor.g + 0.1, diffuseColor.r);
        diffuseColor.rgb *= 0.985 + scan * 0.008 + flicker * 0.007;
        diffuseColor.rgb *= 1.0 + logo * sin(uTime * 1.6) * 0.035;`);
  };
  material.customProgramCacheKey = () => "mbf-screen-motion";
  return material;
}

export function blackCasing() {
  return new THREE.MeshStandardMaterial({ color: "#202020", roughness: 0.86, metalness: 0 });
}

/** Peças em escala unitária, com a base no chão e a frente em +Z. */
export function hardware(kind: "panel" | "rack", texture: THREE.Texture, time = { value: 0 }) {
  const group = new THREE.Group();
  const casing = blackCasing();
  const graphite = new THREE.MeshStandardMaterial({ color: "#2b2b2b", roughness: 0.8 });
  const slot = new THREE.MeshStandardMaterial({ color: "#1a1a1a", roughness: 1 });
  const box = (name: string, size: [number, number, number], position: [number, number, number], material: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.name = name;
    mesh.position.set(...position);
    group.add(mesh);
  };
  if (kind === "panel") {
    box("panel-case", [1, 0.57, 0.035], [0, 0.285, 0], casing);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.45), screenMaterial(texture, time));
    screen.name = "panel-screen";
    screen.position.set(0, 0.285, 0.018);
    group.add(screen);
  } else {
    box("rack-case", [0.36, 1, 0.3], [0, 0.5, 0], casing);
    for (let i = 0; i < 12; i++) {
      const y = 0.07 + i * 0.077;
      box("rack-unit", [0.31, 0.066, 0.012], [0, y, 0.156], graphite);
      for (let vent = 0; vent < 3; vent++) {
        box("rack-vent", [0.21, 0.003, 0.002], [-0.016, y - 0.014 + vent * 0.012, 0.163], slot);
      }
      const led = new THREE.MeshBasicMaterial({ color: i % 3 ? "#686868" : "#bc0319", toneMapped: false });
      led.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = time;
        shader.fragmentShader = shader.fragmentShader.replace("void main() {", "uniform float uTime;\nvoid main() {")
          .replace("#include <opaque_fragment>", `outgoingLight *= 0.25 + 0.75 * step(0.15, sin(uTime * ${(1.1 + i * 0.37).toFixed(2)} + ${i.toFixed(1)}));\n#include <opaque_fragment>`);
      };
      led.customProgramCacheKey = () => `mbf-led-${i}`;
      box("rack-led", [0.005, 0.005, 0.003], [0.136, y, 0.164], led);
    }
    box("rack-rail", [0.014, 0.98, 0.018], [-0.166, 0.5, 0.16], slot);
    box("rack-rail", [0.014, 0.98, 0.018], [0.166, 0.5, 0.16], slot);
  }
  // Os materiais podem ser compartilhados entre as fendas; cada recurso é liberado uma vez.
  const materials = new Set<THREE.Material>([casing, graphite, slot]);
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
