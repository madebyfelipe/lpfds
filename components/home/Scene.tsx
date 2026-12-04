"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { ContactShadows, Outlines, PointMaterial, Preload, useGLTF } from "@react-three/drei";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { OBJECTS, type HubObject, type SectionId } from "./hub-data";

type SceneProps = {
  active: SectionId | null;
  disabled: ReadonlySet<SectionId>;
  reducedMotion: boolean;
  /** Elemento que recebe os eventos de ponteiro (o hub inteiro). */
  eventSource: React.RefObject<HTMLElement | null>;
  onHover: (id: SectionId | null) => void;
  onSelect: (id: SectionId) => void;
  onReady: () => void;
  onFail: () => void;
};

type Palette = { cream: string; black: string; red: string; g100: string; g300: string; g500: string; g700: string; shadow: string };

/** Lê os tokens de cor do CSS (nunca valor cru no 3D). */
function readPalette(): Palette {
  const css = getComputedStyle(document.documentElement);
  const t = (name: string) => css.getPropertyValue(name).trim() || "#000";
  const dark = document.documentElement.dataset.theme === "dark";
  return {
    cream: t("--cream"),
    black: t("--black"),
    red: t("--red"),
    g100: t("--gray-100"),
    g300: t("--gray-300"),
    g500: t("--gray-500"),
    g700: t("--gray-700"),
    // Sombra sempre na tinta mais escura da paleta (no escuro ela some no
    // fundo, em vez de virar halo claro).
    shadow: t(dark ? "--cream" : "--black")
  };
}

/** Paleta que acompanha a troca de tema (o ThemeToggle dispara `mbf-theme`). */
function usePalette(): Palette {
  const [p, setP] = useState(readPalette);
  useEffect(() => {
    const sync = () => setP(readPalette());
    window.addEventListener("mbf-theme", sync);
    return () => window.removeEventListener("mbf-theme", sync);
  }, []);
  return p;
}

// Sem Draco (o decodificador viria de CDN); os .glb usam meshopt, que o
// three-stdlib já traz embutido.
for (const o of OBJECTS) useGLTF.preload(o.model, false, true);

/**
 * Tira a cor da textura depois de amostrar (`gray` 1 = cinza puro) e ajusta o
 * brilho: o rack vem azul e a máquina de escrever verde, fora da paleta.
 */
function grayscale(material: THREE.MeshStandardMaterial, gray: number, gain: number, contrast: number) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGray = { value: gray };
    shader.uniforms.uGain = { value: gain };
    shader.uniforms.uContrast = { value: contrast };
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "uniform float uGray;\nuniform float uGain;\nuniform float uContrast;\nvoid main() {")
      .replace(
        "#include <map_fragment>",
        [
          "#include <map_fragment>",
          "float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));",
          "diffuseColor.rgb = mix(diffuseColor.rgb, vec3(lum), uGray);",
          // Contraste em torno de um cinza médio (linear): amansa as manchas das texturas geradas.
          "diffuseColor.rgb = mix(vec3(0.2), diffuseColor.rgb, uContrast) * uGain;"
        ].join("\n")
      );
  };
  material.customProgramCacheKey = () => "mbf-gray";
}

function Piece({
  item,
  lit,
  inert,
  reducedMotion,
  outline,
  onHover,
  onSelect
}: {
  item: HubObject;
  lit: boolean;
  inert: boolean;
  reducedMotion: boolean;
  outline: string;
  onHover: (id: SectionId | null) => void;
  onSelect: (id: SectionId) => void;
}) {
  const { scene } = useGLTF(item.model, false, true);
  const lift = useRef<THREE.Group>(null);
  const [tx, tz] = item.tilt ?? [0, 0];

  // Cada modelo tem uma malha só (o gltf-transform juntou tudo). A malha vai
  // para um <mesh> nosso — com a transformação do nó, que carrega a
  // dequantização — para receber o <Outlines> do drei.
  const parts = useMemo(() => {
    scene.updateMatrixWorld(true);
    const meshes: { geometry: THREE.BufferGeometry; material: THREE.Material; matrix: THREE.Matrix4 }[] = [];
    scene.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        const material = (mesh.material as THREE.MeshStandardMaterial).clone();
        // Fosco: os mapas de metal/rugosidade dos modelos gerados, sem mapa
        // de ambiente, viram brilho de papel amassado na geometria irregular.
        material.roughnessMap = null;
        material.metalnessMap = null;
        material.roughness = 0.82;
        material.metalness = 0;
        if (material.map) material.map.anisotropy = 4;
        if (item.gray !== undefined) grayscale(material, item.gray, item.gain ?? 1, item.contrast ?? 1);
        // Malha gerada por IA vem facetada: normais suavizadas até 60°.
        const geometry = item.smooth ? toCreasedNormals(mesh.geometry, Math.PI / 3) : mesh.geometry;
        meshes.push({ geometry, material, matrix: mesh.matrixWorld.clone() });
      }
    });
    // Tamanho pela maior dimensão do modelo em pé; apoio medido já inclinado.
    const dims = new THREE.Box3().setFromObject(scene).getSize(new THREE.Vector3());
    const scale = item.size / Math.max(dims.x, dims.y, dims.z);
    const tilt = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tx, 0, tz));
    const box = new THREE.Box3();
    for (const m of meshes) {
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      box.union(m.geometry.boundingBox!.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(tilt, m.matrix)));
    }
    const center = box.getCenter(new THREE.Vector3());
    // Centro em x/z, base apoiada em y=0.
    const offset = new THREE.Vector3(-center.x, -box.min.y, -center.z).multiplyScalar(scale);
    return { meshes, scale, offset };
  }, [scene, item.size, item.gray, item.gain, item.contrast, item.smooth, tx, tz]);

  useFrame((_, delta) => {
    if (!lift.current) return;
    const alvo = lit && !reducedMotion ? 0.06 : 0;
    lift.current.position.y = THREE.MathUtils.damp(lift.current.position.y, alvo, 10, delta);
  });

  const handlers = inert
    ? {}
    : {
        onPointerOver: (e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          onHover(item.section);
        },
        onPointerOut: (e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          onHover(null);
        },
        onClick: (e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          onSelect(item.section);
        }
      };

  return (
    <group position={item.position} rotation={[0, item.rotationY, 0]}>
      <group ref={lift}>
        <group position={parts.offset} scale={parts.scale} {...handlers}>
          <group rotation={[tx, 0, tz]}>
            {parts.meshes.map((m, i) => (
              <mesh key={i} geometry={m.geometry} material={m.material} matrixAutoUpdate={false} matrix={m.matrix}>
                <Outlines visible={lit} color={outline} thickness={3} />
              </mesh>
            ))}
          </group>
        </group>
      </group>
    </group>
  );
}

type Cable = { tone: "black" | "g500" | "g700" | "red"; radius: number; points: [number, number, number][] };

// Cabos: descem do alto (fora do quadro) num feixe que se abre, caem por
// cima dos aparelhos, entram por trás deles ou escorrem até o chão. Um
// vermelho só, a ênfase da cena, no CRT do portfólio.
const CABLES: Cable[] = [
  { tone: "red", radius: 0.024, points: [[0.9, 12, -2.6], [0.6, 7, -2.2], [0.05, 3.4, -1.6], [-0.4, 1.4, -1.25], [-0.4, 0.8, -0.85], [-0.35, 0.75, -0.55]] },
  { tone: "black", radius: 0.028, points: [[-0.6, 12, -1.6], [-0.7, 6, -0.9], [-0.55, 3.2, -0.45], [-0.3, 2.77, -0.3], [0.1, 2.75, -0.33], [0.45, 2.3, -0.5], [0.58, 1.0, -0.55], [0.62, 0.03, -0.2], [0.45, 0.03, 0.55], [0.3, 0.05, 0.9]] },
  { tone: "g700", radius: 0.02, points: [[0.3, 12, -2.0], [0.15, 6.5, -1.3], [-0.05, 3.6, -0.7], [-0.1, 2.8, -0.4], [-0.12, 2.6, -0.35]] },
  { tone: "black", radius: 0.034, points: [[1.6, 12, -2.8], [1.9, 7, -2.2], [1.7, 4, -1.2], [1.5, 2.9, -0.8], [1.45, 2.6, -0.75]] },
  { tone: "g500", radius: 0.018, points: [[2.3, 12, -1.9], [2.0, 7.5, -1.5], [1.85, 4.2, -0.9], [1.7, 3.0, -0.6], [1.65, 2.6, -0.55]] },
  { tone: "black", radius: 0.022, points: [[2.9, 12, -2.4], [2.8, 6, -1.6], [2.45, 2.5, -0.7], [2.35, 0.8, -0.2], [2.2, 0.03, 0.5], [1.6, 0.03, 0.78], [1.25, 0.06, 1.05]] },
  { tone: "g700", radius: 0.024, points: [[-1.4, 12, -2.2], [-1.5, 6, -1.6], [-1.6, 1.6, -0.9], [-1.8, 0.04, -0.4], [-1.85, 0.25, 0.1]] },
  { tone: "g500", radius: 0.014, points: [[-0.35, 0.05, 0.9], [-0.75, 0.03, 0.75], [-1.05, 0.03, 0.35], [-0.85, 0.3, 0.0]] }
];

function Cables({ palette }: { palette: Palette }) {
  const geometries = useMemo(
    () =>
      CABLES.map((c) => {
        const curve = new THREE.CatmullRomCurve3(c.points.map((p) => new THREE.Vector3(...p)), false, "centripetal");
        return new THREE.TubeGeometry(curve, 160, c.radius, 8, false);
      }),
    []
  );
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);

  return (
    <group>
      {CABLES.map((c, i) => (
        <mesh key={i} geometry={geometries[i]} raycast={() => null}>
          <meshStandardMaterial color={palette[c.tone]} roughness={0.45} />
        </mesh>
      ))}
    </group>
  );
}

/** Poeira caindo devagar. Não existe com movimento reduzido. */
function Dust({ color }: { color: string }) {
  const ref = useRef<THREE.Points>(null);
  const COUNT = 140;
  const { positions, seeds } = useMemo(() => {
    const positions = new Float32Array(COUNT * 3);
    const seeds = new Float32Array(COUNT);
    // Pseudoaleatório fixo: a mesma poeira a cada visita.
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < COUNT; i++) {
      positions[i * 3] = -3.2 + rnd() * 6.8;
      positions[i * 3 + 1] = rnd() * 5;
      positions[i * 3 + 2] = -2.4 + rnd() * 4.4;
      seeds[i] = rnd() * Math.PI * 2;
    }
    return { positions, seeds };
  }, []);

  useFrame(({ clock }, delta) => {
    const geo = ref.current?.geometry;
    if (!geo) return;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const t = clock.elapsedTime;
    for (let i = 0; i < COUNT; i++) {
      let y = pos.getY(i) - delta * (0.12 + (seeds[i] % 1) * 0.1);
      if (y < 0) y = 5;
      pos.setY(i, y);
      pos.setX(i, pos.getX(i) + Math.sin(t * 0.5 + seeds[i]) * delta * 0.05);
    }
    pos.needsUpdate = true;
  });

  return (
    <points ref={ref} raycast={() => null}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <PointMaterial transparent color={color} size={0.035} sizeAttenuation depthWrite={false} opacity={0.8} />
    </points>
  );
}

/**
 * Câmera: mede a pilha já montada e acha a distância em que ela cabe na área
 * livre (no desktop, à direita do menu; no celular, o quadro todo). Desloca o
 * centro óptico com setViewOffset — a perspectiva continua a mesma. O
 * ponteiro move a câmera de leve; com movimento reduzido ela fica parada.
 */
function Rig({ stack, reducedMotion, fog }: { stack: React.RefObject<THREE.Group | null>; reducedMotion: boolean; fog: string }) {
  const camera = useThree((s) => s.camera as THREE.PerspectiveCamera);
  const size = useThree((s) => s.size);
  const pointer = useThree((s) => s.pointer);
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  const base = useRef(new THREE.Vector3());
  const look = useRef(new THREE.Vector3());

  useLayoutEffect(() => {
    const group = stack.current;
    if (!group) return;
    group.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(group);
    const center = box.getCenter(new THREE.Vector3());
    // Mira um pouco abaixo do centro: o chão em primeiro plano pesa menos.
    look.current.copy(center).add(new THREE.Vector3(0, -0.1, 0));

    const aspect = size.width / size.height;
    const wide = size.width > 860;
    // Área livre em frações da meia-tela, e onde fica o centro dela: no
    // desktop em 0,69 da largura; no celular um pouco abaixo do meio, com os
    // cabos ocupando o alto do quadro.
    const fw = wide ? 0.56 : 0.92;
    const fh = wide ? 0.72 : 0.7;
    const shiftX = wide ? 0.19 : 0;
    const shiftY = wide ? 0.05 : 0.08;

    const dir = new THREE.Vector3(0.3, 0.34, 1).normalize();
    const corners = [0, 1, 2, 3, 4, 5, 6, 7].map(
      (i) => new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z)
    );
    camera.clearViewOffset();
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    let dist = 10;
    for (let k = 0; k < 5; k++) {
      camera.position.copy(look.current).addScaledVector(dir, dist);
      camera.lookAt(look.current);
      camera.updateMatrixWorld(true);
      let m = 0;
      for (const c of corners) {
        const p = c.clone().project(camera);
        m = Math.max(m, Math.abs(p.x) / fw, Math.abs(p.y) / fh);
      }
      dist *= m;
    }
    base.current.copy(look.current).addScaledVector(dir, dist);
    camera.position.copy(base.current);
    camera.lookAt(look.current);
    camera.setViewOffset(size.width, size.height, -size.width * shiftX, -size.height * shiftY, size.width, size.height);
    camera.updateProjectionMatrix();

    // A névoa começa depois da pilha e funde o chão e os cabos no fundo.
    scene.fog = new THREE.Fog(fog, dist * 1.05, dist * 2.6);
    invalidate();
  }, [camera, size, stack, scene, fog, invalidate]);

  useFrame((_, delta) => {
    if (reducedMotion) return;
    const tx = base.current.x + pointer.x * 0.7;
    const ty = base.current.y + pointer.y * 0.35;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, tx, 3, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, ty, 3, delta);
    camera.lookAt(look.current);
  });

  return null;
}

function Ready({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    onReady();
  }, [onReady]);
  return null;
}

export default function Scene({
  active,
  disabled,
  reducedMotion,
  eventSource,
  onHover,
  onSelect,
  onReady,
  onFail
}: SceneProps) {
  const palette = usePalette();
  const stack = useRef<THREE.Group>(null);

  return (
    <Canvas
      className="hub-canvas"
      eventSource={eventSource as React.RefObject<HTMLElement>}
      eventPrefix="client"
      dpr={[1, 1.75]}
      flat
      gl={{ antialias: true, powerPreference: "high-performance" }}
      camera={{ fov: 28, near: 0.1, far: 120, position: [3, 4, 12] }}
      frameloop={reducedMotion ? "demand" : "always"}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", onFail, { once: true });
      }}
      aria-hidden="true"
    >
      <color attach="background" args={[palette.cream]} />
      <hemisphereLight args={[0xffffff, 0xb8b8b8, 2.2]} />
      <directionalLight position={[4, 8, 6]} intensity={2.1} />
      <directionalLight position={[-6, 3, -2]} intensity={0.6} />
      {/* Chão claro, um tom abaixo do fundo; a névoa o funde no horizonte. */}
      <mesh rotation-x={-Math.PI / 2} raycast={() => null}>
        <planeGeometry args={[200, 200]} />
        <meshBasicMaterial color={palette.g100} />
      </mesh>
      <Suspense fallback={null}>
        <group ref={stack}>
          {OBJECTS.map((item) => (
            <Piece
              key={item.id}
              item={item}
              lit={active === item.section}
              inert={disabled.has(item.section)}
              reducedMotion={reducedMotion}
              outline={palette.red}
              onHover={onHover}
              onSelect={onSelect}
            />
          ))}
        </group>
        <Cables palette={palette} />
        {reducedMotion ? null : <Dust color={palette.g300} />}
        <ContactShadows
          position={[0, 0.003, 0]}
          scale={11}
          resolution={1024}
          blur={2.2}
          far={3}
          opacity={0.42}
          color={palette.shadow}
          frames={1}
        />
        <Rig stack={stack} reducedMotion={reducedMotion} fog={palette.cream} />
        <Preload all />
        <Ready onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
