"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { ContactShadows, Outlines, Preload, useGLTF } from "@react-three/drei";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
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

/** Lê um token de cor do CSS (nunca valor cru no 3D). */
function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "#000";
}

// Sem Draco (o decodificador viria de CDN); os .glb usam meshopt, que o
// three-stdlib já traz embutido.
for (const o of OBJECTS) useGLTF.preload(o.model, false, true);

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
        material.roughness = Math.max(material.roughness ?? 1, 0.62);
        material.metalness = 0;
        meshes.push({ geometry: mesh.geometry, material, matrix: mesh.matrixWorld.clone() });
      }
    });
    // Tamanho pela maior dimensão do modelo em pé; apoio medido já inclinado.
    const dims = new THREE.Box3().setFromObject(scene).getSize(new THREE.Vector3());
    const scale = item.size / Math.max(dims.x, dims.y, dims.z);
    const tilt = new THREE.Matrix4().makeRotationX(item.tiltX ?? 0);
    const box = new THREE.Box3();
    for (const m of meshes) {
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      box.union(m.geometry.boundingBox!.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(tilt, m.matrix)));
    }
    const center = box.getCenter(new THREE.Vector3());
    // Centro em x/z, base apoiada em y=0.
    const offset = new THREE.Vector3(-center.x, -box.min.y, -center.z).multiplyScalar(scale);
    return { meshes, scale, offset };
  }, [scene, item.size, item.tiltX]);

  useFrame((_, delta) => {
    if (!lift.current) return;
    const alvo = lit && !reducedMotion ? 0.08 : 0;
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
          <group rotation={[item.tiltX ?? 0, 0, 0]}>
            {parts.meshes.map((m, i) => (
              <mesh
                key={i}
                geometry={m.geometry}
                material={m.material}
                matrixAutoUpdate={false}
                matrix={m.matrix}
              >
                <Outlines visible={lit} color={outline} thickness={3} />
              </mesh>
            ))}
          </group>
        </group>
      </group>
    </group>
  );
}

/**
 * Câmera: enquadra a pilha conforme a proporção da tela e, no desktop,
 * desloca o centro óptico para a direita (o menu ocupa a esquerda) com
 * setViewOffset — a perspectiva continua a mesma. O ponteiro move a câmera
 * de leve (parallax); com movimento reduzido ela fica parada.
 */
function Rig({ reducedMotion }: { reducedMotion: boolean }) {
  const camera = useThree((s) => s.camera as THREE.PerspectiveCamera);
  const size = useThree((s) => s.size);
  const pointer = useThree((s) => s.pointer);
  const base = useRef(new THREE.Vector3());
  // Centro da pilha (vai de x≈-1,3 a x≈2 e sobe até ≈3).
  const look = useMemo(() => new THREE.Vector3(0.35, 1.25, 0.2), []);

  useLayoutEffect(() => {
    const aspect = size.width / size.height;
    const wide = aspect > 1.15;
    // Distância para a pilha caber: meia-largura ~2,5 ocupando `fill` da
    // meia-tela (no desktop o menu fica com a esquerda), meia-altura ~1,9.
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const fill = wide ? 0.56 : 0.94;
    const halfWidth = wide ? 2.5 : 2.15;
    const dist = Math.max(halfWidth / (fill * tanHalf * aspect), 2.0 / tanHalf);
    base.current.set(look.x + dist * 0.2, look.y + dist * 0.17, look.z + dist);
    camera.position.copy(base.current);
    camera.lookAt(look);
    if (wide) {
      camera.setViewOffset(size.width, size.height, -size.width * 0.17, 0, size.width, size.height);
    } else {
      camera.clearViewOffset();
    }
    camera.updateProjectionMatrix();
  }, [camera, size, look]);

  useFrame((_, delta) => {
    if (reducedMotion) return;
    const tx = base.current.x + pointer.x * 0.9;
    const ty = base.current.y + pointer.y * 0.45;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, tx, 3, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, ty, 3, delta);
    camera.lookAt(look);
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
  // Sombra sempre na tinta mais escura da paleta (no tema escuro ela some no
  // fundo, em vez de virar um halo claro).
  const colors = useMemo(() => {
    const dark = document.documentElement.dataset.theme === "dark";
    return { outline: token("--red"), shadow: token(dark ? "--cream" : "--black") };
  }, []);

  return (
    <Canvas
      className="hub-canvas"
      eventSource={eventSource as React.RefObject<HTMLElement>}
      eventPrefix="client"
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      camera={{ fov: 30, near: 0.1, far: 60, position: [2.1, 2.5, 9.2] }}
      frameloop={reducedMotion ? "demand" : "always"}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", onFail, { once: true });
      }}
      aria-hidden="true"
    >
      <hemisphereLight args={[0xffffff, 0x8a8a8a, 1.6]} />
      <directionalLight position={[4, 7, 5]} intensity={1.9} />
      <directionalLight position={[-5, 3, -2]} intensity={0.5} />
      <Rig reducedMotion={reducedMotion} />
      <Suspense fallback={null}>
        <group position={[0, 0, 0]}>
          {OBJECTS.map((item) => (
            <Piece
              key={item.id}
              item={item}
              lit={active === item.section}
              inert={disabled.has(item.section)}
              reducedMotion={reducedMotion}
              outline={colors.outline}
              onHover={onHover}
              onSelect={onSelect}
            />
          ))}
        </group>
        <ContactShadows
          position={[0, 0.001, 0.2]}
          scale={9}
          resolution={512}
          blur={2.6}
          far={2.4}
          opacity={0.32}
          color={colors.shadow}
          frames={1}
        />
        <Preload all />
        <Ready onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
