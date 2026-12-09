"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { ContactShadows, PointMaterial, useGLTF, useTexture } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { CABLES, OBJECTS, PALETTE, type HubObject, type SectionId } from "./hub-data";
import { createScreenTexture, monitorScreenGeometry } from "./crt-screen";

type SceneProps = {
  active: SectionId | null;
  motion: boolean;
  pointer: RefObject<{ x: number; y: number }>;
  onHover: (id: SectionId | null) => void;
  onSelect: (id: SectionId) => void;
  onReady: () => void;
  onFail: () => void;
};

// O módulo só é importado após a primeira pintura; carrega os GLBs em paralelo.
for (const model of new Set(OBJECTS.flatMap((item) => item.model ? [item.model] : []))) {
  useGLTF.preload(model, false, true);
}
useTexture.preload("/logo-mbf-oval.png");

function screenMaterial(texture: THREE.Texture) {
  return new THREE.MeshStandardMaterial({
    map: texture, emissiveMap: texture, emissive: "#ffffff",
    emissiveIntensity: 0.22, roughness: 0.48, metalness: 0, toneMapped: false
  });
}

function Piece({ item, texture, lit, onHover, onSelect }: {
  item: HubObject; texture: THREE.Texture; lit: boolean;
  onHover: SceneProps["onHover"]; onSelect: SceneProps["onSelect"];
}) {
  const { scene } = useGLTF(item.model!, false, true);
  const invalidate = useThree((state) => state.invalidate);
  const prepared = useMemo(() => {
    // Clone mantém geometria/texturas compartilhadas; só os materiais são próprios.
    const clone = scene.clone(true);
    const materials: THREE.MeshStandardMaterial[] = [];
    const screens: THREE.MeshStandardMaterial[] = [];
    const screenGeometries: THREE.BufferGeometry[] = [];
    const meshes: THREE.Mesh[] = [];
    clone.traverse((node) => { if (node instanceof THREE.Mesh) meshes.push(node); });
    for (const mesh of meshes) {
      if (item.kind === "crt" && mesh.name.startsWith("sticker_")) {
        mesh.visible = false;
        continue;
      }
      const sourceMaterials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const copies = sourceMaterials.map((source) => {
        const material = source.clone() as THREE.MeshStandardMaterial;
        material.roughness = 0.72;
        material.metalness = 0.08;
        material.metalnessMap = null;
        material.roughnessMap = null;
        if (item.kind === "crt") {
          material.map = null;
          material.color.set(mesh.name === "crt_monitor" ? "#1a1a1a" : "#2b2b2b");
          material.emissiveMap = null;
          material.emissive.set("#000000");
        } else if (item.dark) {
          // Dessatura o albedo, preservando os detalhes do rack e do console.
          material.onBeforeCompile = (shader) => {
            shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>",
              "#include <map_fragment>\nfloat mbfLum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));\ndiffuseColor.rgb = vec3(mbfLum) * vec3(0.15, 0.20, 0.29);");
          };
          material.customProgramCacheKey = () => "mbf-blue-black";
        }
        materials.push(material);
        return material;
      });
      mesh.material = Array.isArray(mesh.material) ? copies : copies[0];
      if (item.kind === "crt" && mesh.name === "crt_monitor") {
        const geometry = monitorScreenGeometry(mesh.geometry);
        const material = screenMaterial(texture);
        mesh.add(new THREE.Mesh(geometry, material));
        screens.push(material);
        screenGeometries.push(geometry);
      }
    }
    const box = new THREE.Box3().setFromObject(clone);
    const dimensions = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    clone.position.sub(new THREE.Vector3(center.x, box.min.y, center.z));
    const normalized = new THREE.Group();
    normalized.add(clone);
    normalized.scale.setScalar(item.size / Math.max(dimensions.x, dimensions.y, dimensions.z));
    const tilted = new THREE.Group();
    tilted.add(normalized);
    if (item.model === "/models/crt.glb") {
      // shortcut: vidro plano à frente da malha Polyy; recortar a malha se precisar de curvatura.
      const geometry = new THREE.PlaneGeometry(item.size * 0.65, item.size * 0.48);
      const material = screenMaterial(texture);
      const screen = new THREE.Mesh(geometry, material);
      screen.position.set(0, item.size * 0.62, item.size * 0.495);
      tilted.add(screen);
      screens.push(material);
      screenGeometries.push(geometry);
    }
    tilted.rotation.set(...item.rotation);
    const support = new THREE.Box3().setFromObject(tilted);
    tilted.position.y = -support.min.y;
    return { object: tilted, materials, screens, screenGeometries };
  }, [scene, item, texture]);

  useEffect(() => {
    for (const material of prepared.materials) {
      material.emissive.set(PALETTE.blue);
      material.emissiveIntensity = lit ? 0.06 : 0;
    }
    for (const material of prepared.screens) {
      material.emissiveIntensity = lit ? 0.35 : 0.22;
    }
    invalidate();
  }, [lit, prepared, invalidate]);
  useEffect(() => () => {
    prepared.materials.forEach((material) => material.dispose());
    prepared.screens.forEach((material) => material.dispose());
    prepared.screenGeometries.forEach((geometry) => geometry.dispose());
  }, [prepared]);

  return (
    <group position={item.position}
      onPointerOver={(event: ThreeEvent<PointerEvent>) => { event.stopPropagation(); onHover(item.section); }}
      onPointerOut={(event: ThreeEvent<PointerEvent>) => { event.stopPropagation(); onHover(null); }}
      onClick={(event: ThreeEvent<MouseEvent>) => { event.stopPropagation(); onSelect(item.section); }}>
      <primitive object={prepared.object} dispose={null} />
    </group>
  );
}

function FlatDisplay({ item, texture, lit, onHover, onSelect }: {
  item: HubObject; texture: THREE.Texture; lit: boolean;
  onHover: SceneProps["onHover"]; onSelect: SceneProps["onSelect"];
}) {
  // O canto inferior apoia no chão mesmo com a tela inclinada.
  const support = Math.sin(Math.abs(item.rotation[2])) * item.size / 2 + 0.04;
  return (
    <group position={[item.position[0], support, item.position[2]]} rotation={item.rotation}
      onPointerOver={(event) => { event.stopPropagation(); onHover(item.section); }}
      onPointerOut={(event) => { event.stopPropagation(); onHover(null); }}
      onClick={(event) => { event.stopPropagation(); onSelect(item.section); }}>
      <mesh position={[0, 0.83, 0]}>
        <boxGeometry args={[item.size, 1.66, 0.1]} />
        <meshStandardMaterial color={PALETTE.dark} roughness={0.6}
          emissive={PALETTE.blue} emissiveIntensity={lit ? 0.06 : 0} />
      </mesh>
      <mesh position={[0, 0.85, 0.052]}>
        <planeGeometry args={[item.size - 0.28, 1.35]} />
        <meshBasicMaterial map={texture} toneMapped={false} color={lit ? "#c9ddff" : PALETTE.white} />
      </mesh>
      <mesh position={[1.17, 0.08, 0.053]}>
        <circleGeometry args={[0.014, 12]} /><meshBasicMaterial color={PALETTE.lightBlue} />
      </mesh>
    </group>
  );
}

function Rack({ item, lit, onHover, onSelect }: {
  item: HubObject; lit: boolean;
  onHover: SceneProps["onHover"]; onSelect: SceneProps["onSelect"];
}) {
  return <group position={item.position} rotation={item.rotation}
    onPointerOver={(event) => { event.stopPropagation(); onHover(item.section); }}
    onPointerOut={(event) => { event.stopPropagation(); onHover(null); }}
    onClick={(event) => { event.stopPropagation(); onSelect(item.section); }}>
    <mesh position={[0, item.size / 2, 0]}>
      <boxGeometry args={[1.38, item.size, 0.95]} />
      <meshStandardMaterial color="#1a1a1a" roughness={0.72} />
    </mesh>
    {Array.from({ length: 14 }, (_, i) => <group key={i} position={[0, 0.22 + i * 0.28, 0.48]}>
      <mesh>
        <boxGeometry args={[1.15, 0.23, 0.035]} />
        <meshStandardMaterial color="#2b2b2b" roughness={0.65} metalness={0.15} />
      </mesh>
      {[0, 1, 2].map((slot) => <mesh key={slot} position={[-0.12, (slot - 1) * 0.045, 0.02]}>
        <boxGeometry args={[0.73, 0.018, 0.008]} />
        <meshStandardMaterial color="#080808" roughness={1} />
      </mesh>)}
      <mesh position={[0.47, 0, 0.025]}>
        <sphereGeometry args={[0.014, 8, 6]} />
        <meshStandardMaterial color={i % 4 === 0 ? "#d47a55" : "#73aa8c"}
          emissive={i % 4 === 0 ? "#d47a55" : "#73aa8c"} emissiveIntensity={lit ? 1.5 : 0.6} toneMapped={false} />
      </mesh>
    </group>)}
  </group>;
}

function Cables() {
  const geometries = useMemo(() => CABLES.map((cable) => new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(cable.points.map((point) => new THREE.Vector3(...point))),
    96, cable.radius, 6, false
  )), []);
  useEffect(() => () => geometries.forEach((geometry) => geometry.dispose()), [geometries]);
  return <group>{CABLES.map((cable, i) => (
    <mesh key={i} geometry={geometries[i]} raycast={() => null}>
      <meshStandardMaterial color={cable.color} roughness={0.38} metalness={0.12} />
    </mesh>
  ))}</group>;
}

function Rubble() {
  return <group>{Array.from({ length: 30 }, (_, i) => {
    const size = 0.035 + ((i * 17) % 9) * 0.008;
    return <mesh key={i} position={[-3.35 + (i % 15) * 0.18, size * 0.62, 0.52 + Math.sin(i * 3.4) * 0.22]}
      rotation={[i * 0.8, i * 1.2, i * 0.6]} scale={[1.5, 0.8, 1]} raycast={() => null}>
      <dodecahedronGeometry args={[size, 0]} />
      <meshStandardMaterial color={i % 3 ? "#c4cad7" : PALETTE.stone} roughness={1} />
    </mesh>;
  })}</group>;
}

function Dust({ motion }: { motion: boolean }) {
  const points = useRef<THREE.Points>(null);
  const time = useRef(0);
  const positions = useMemo(() => {
    const result = new Float32Array(180 * 3);
    for (let i = 0; i < 180; i++) {
      result[i * 3] = ((i * 73) % 179) / 179 * 12 - 6;
      result[i * 3 + 1] = ((i * 47) % 181) / 181 * 7;
      result[i * 3 + 2] = ((i * 31) % 173) / 173 * 7 - 3;
    }
    return result;
  }, []);
  useFrame((_, delta) => {
    if (!motion || !points.current) return;
    time.current += Math.min(delta, 0.05);
    const attribute = points.current.geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < 180; i++) {
      attribute.setX(i, positions[i * 3] + Math.sin(time.current * 0.3 + i) * 0.1);
      attribute.setY(i, (positions[i * 3 + 1] - time.current * 0.075 % 7 + 7) % 7);
    }
    attribute.needsUpdate = true;
  });
  return <points ref={points} raycast={() => null}>
    <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions.slice(), 3]} /></bufferGeometry>
    <PointMaterial transparent color={PALETTE.white} size={0.045} sizeAttenuation depthWrite={false} opacity={0.8} />
  </points>;
}

function Rig({ stack, motion, pointer }: {
  stack: RefObject<THREE.Group | null>; motion: boolean; pointer: SceneProps["pointer"];
}) {
  const camera = useThree((state) => state.camera as THREE.PerspectiveCamera);
  const { width, height } = useThree((state) => state.size);
  const scene = useThree((state) => state.scene);
  const invalidate = useThree((state) => state.invalidate);
  const base = useRef(new THREE.Vector3());
  const target = useRef(new THREE.Vector3());
  useLayoutEffect(() => {
    if (!stack.current) return;
    const box = new THREE.Box3().setFromObject(stack.current);
    target.current.copy(box.getCenter(new THREE.Vector3()));
    const wide = width > 860;
    const corners = Array.from({ length: 8 }, (_, i) => new THREE.Vector3(
      i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z
    ));
    camera.clearViewOffset();
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    let distance = 13;
    for (let i = 0; i < 7; i++) {
      camera.position.set(target.current.x + distance * 0.035, 0.72, target.current.z + distance);
      camera.lookAt(target.current);
      camera.updateMatrixWorld(true);
      let fit = 0;
      for (const corner of corners) {
        const projected = corner.clone().project(camera);
        fit = Math.max(fit, Math.abs(projected.x) / (wide ? 0.59 : 0.93), Math.abs(projected.y) / 0.68);
      }
      distance *= fit;
    }
    base.current.set(target.current.x + distance * 0.035, 0.72, target.current.z + distance);
    camera.position.copy(base.current);
    camera.lookAt(target.current);
    camera.setViewOffset(width, height, wide ? -width * 0.18 : 0, -height * 0.06, width, height);
    camera.updateProjectionMatrix();
    scene.fog = new THREE.Fog(PALETTE.fog, distance * 1.05, distance * 2.5);
    invalidate();
    // TODO(visual): calibrar o enquadramento baixo e o espaço do menu com Felipe/Hermes.
  }, [camera, width, height, stack, scene, invalidate]);
  useEffect(() => {
    if (!motion) {
      camera.position.copy(base.current);
      camera.lookAt(target.current);
      invalidate();
    }
  }, [camera, motion, invalidate]);
  useFrame((_, delta) => {
    if (!motion) return;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, base.current.x + pointer.current.x * 0.28, 3, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, base.current.y + pointer.current.y * 0.1, 3, delta);
    camera.lookAt(target.current);
  });
  return null;
}

function Runtime({ onReady, onFail }: Pick<SceneProps, "onReady" | "onFail">) {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    const lost = (event: Event) => { event.preventDefault(); onFail(); };
    gl.domElement.addEventListener("webglcontextlost", lost);
    onReady();
    return () => gl.domElement.removeEventListener("webglcontextlost", lost);
  }, [gl, onReady, onFail]);
  return null;
}

function World(props: SceneProps) {
  const stack = useRef<THREE.Group>(null);
  const logo = useTexture("/logo-mbf-oval.png");
  const texture = useMemo(() => createScreenTexture(logo.image as HTMLImageElement), [logo]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <>
    <group ref={stack}>
      {OBJECTS.map((item) => item.kind === "flat"
        ? <FlatDisplay key={item.id} item={item} texture={texture} lit={props.active === item.section} onHover={props.onHover} onSelect={props.onSelect} />
        : item.kind === "rack"
        ? <Rack key={item.id} item={item} lit={props.active === item.section} onHover={props.onHover} onSelect={props.onSelect} />
        : <Piece key={item.id} item={item} texture={texture} lit={props.active === item.section} onHover={props.onHover} onSelect={props.onSelect} />)}
    </group>
    <Cables /><Rubble /><Dust motion={props.motion} />
    <ContactShadows position={[0, 0.002, 0]} scale={15} resolution={512} blur={2.5}
      far={4.5} opacity={0.32} color="#52688e" frames={1} />
    <Rig stack={stack} motion={props.motion} pointer={props.pointer} />
    <EffectComposer multisampling={0}>
      <Bloom intensity={0.16} luminanceThreshold={0.9} luminanceSmoothing={0.35} mipmapBlur />
    </EffectComposer>
    <Runtime onReady={props.onReady} onFail={props.onFail} />
  </>;
}

export default function Scene(props: SceneProps) {
  return <Canvas className="hub-canvas" dpr={[1, 1.5]}
    style={{ cursor: props.active ? "pointer" : "default" }}
    gl={{ antialias: true, alpha: true, powerPreference: "default" }}
    camera={{ fov: 30, near: 0.1, far: 100, position: [0, 0.72, 16] }}
    frameloop={props.motion ? "always" : "demand"} aria-hidden="true">
    <hemisphereLight args={[PALETTE.white, PALETTE.lightBlue, 2.4]} />
    <directionalLight position={[-4, 8, 6]} intensity={2.7} />
    <directionalLight position={[5, 4, -2]} color={PALETTE.lightBlue} intensity={1.3} />
    <mesh rotation-x={-Math.PI / 2} position={[0, -0.008, 0]} raycast={() => null}>
      <planeGeometry args={[200, 200]} /><meshBasicMaterial color={PALETTE.white} />
    </mesh>
    <Suspense fallback={null}><World {...props} /></Suspense>
  </Canvas>;
}
