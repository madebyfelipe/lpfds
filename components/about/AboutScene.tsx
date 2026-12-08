"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Float, OrbitControls, useGLTF, useTexture } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { screenMaterial } from "@/components/home/hardware";
import { usePalette } from "@/components/home/scene-textures";
import { AUTO_SPIN, coverCrop, followRotation } from "./about-data";

const MODEL = "/models/pp018.glb";
/** Vidro da tela do PP018 (Pixel Palace) em unidades do modelo: largura, altura e altura do centro. */
const SCREEN = { w: 0.58, h: 0.4, y: 0.33 } as const;

type Props = { photo: string; mobile: boolean; paused: boolean; onReady: () => void; onFail: () => void };

/** CRT PSX (PP018, Pixel Palace) com a foto do Felipe na tela. */
function Monitor({ photo, mobile, paused, onReady }: Omit<Props, "onFail">) {
  const { scene } = useGLTF(MODEL, false, true);
  const texture = useTexture(photo);
  const time = useMemo(() => ({ value: 0 }), []);
  const turn = useRef<THREE.Group>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const prepared = useMemo(() => {
    const source = scene.clone(true);
    // Estilo PSX: textura sem suavização, material original do pack.
    source.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const map = (child.material as THREE.MeshStandardMaterial).map;
      if (map) { map.magFilter = THREE.NearestFilter; map.minFilter = THREE.NearestFilter; map.generateMipmaps = false; map.needsUpdate = true; }
    });
    source.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(source);
    const center = box.getCenter(new THREE.Vector3());
    const dims = box.getSize(new THREE.Vector3());
    const w = SCREEN.w, h = SCREEN.h;
    const image = texture.image as HTMLImageElement;
    const crop = coverCrop(image.width / image.height, w / h);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.repeat.set(crop.repeat[0], crop.repeat[1]);
    texture.offset.set(crop.offset[0], crop.offset[1]);
    const screen = screenMaterial(texture, time);
    const display = new THREE.Mesh(new THREE.PlaneGeometry(w, h), screen);
    display.position.set(center.x, box.min.y + SCREEN.y, box.max.z + 0.003);
    const offset = new THREE.Group();
    offset.position.set(-center.x, -center.y, -center.z);
    offset.add(source, display);
    const root = new THREE.Group();
    root.scale.setScalar(1.7 / Math.max(dims.x, dims.y, dims.z));
    root.add(offset);
    return { root, dispose: () => { screen.dispose(); display.geometry.dispose(); } };
  }, [scene, texture, time]);
  useEffect(() => () => prepared.dispose(), [prepared]);
  useEffect(() => { onReady(); }, [onReady]);

  // Segue o cursor na janela inteira, não só sobre o canvas.
  useEffect(() => {
    if (mobile) return;
    const move = (event: PointerEvent) => {
      pointer.current.x = event.clientX / window.innerWidth * 2 - 1;
      pointer.current.y = -(event.clientY / window.innerHeight * 2 - 1);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [mobile]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    time.value += dt;
    const group = turn.current;
    if (!group || paused) return;
    if (mobile) { group.rotation.y += AUTO_SPIN * dt; return; }
    const target = followRotation(pointer.current.x, pointer.current.y);
    const k = 1 - Math.exp(-3 * dt);
    group.rotation.y += (target.y - group.rotation.y) * k;
    group.rotation.x += (target.x - group.rotation.x) * k;
  });

  return (
    <Float speed={paused ? 0 : 1.5} rotationIntensity={0.5} floatIntensity={0.5}>
      <group ref={turn}><primitive object={prepared.root} /></group>
    </Float>
  );
}

/**
 * Canvas próprio da página: CRT com a foto que flutua, segue o cursor e gira
 * com arrasto (sem zoom nem pan). No celular, sem arrasto (a página rola) e com giro lento.
 */
export default function AboutScene(props: Props) {
  const palette = usePalette();
  return (
    <Canvas className="sobre__canvas" dpr={[1, 1.5]} flat frameloop={props.paused ? "demand" : "always"}
      gl={{ antialias: true, powerPreference: "high-performance", stencil: false }}
      camera={{ fov: 32, position: [0, 0, 4.4] }} aria-hidden="true"
      onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", props.onFail, { once: true })}>
      <hemisphereLight args={[palette.screen, palette.gray, 2.4]} />
      <directionalLight position={[-3, 4, 5]} intensity={2.2} />
      <directionalLight position={[4, 1, -3]} intensity={0.8} />
      <Suspense fallback={null}>
        <Monitor photo={props.photo} mobile={props.mobile} paused={props.paused} onReady={props.onReady} />
      </Suspense>
      {props.mobile ? null : <OrbitControls enableZoom={false} enablePan={false} rotateSpeed={0.6}
        minPolarAngle={Math.PI / 3} maxPolarAngle={(2 * Math.PI) / 3} />}
    </Canvas>
  );
}
