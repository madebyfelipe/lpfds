"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Clone, ContactShadows, PointMaterial, useGLTF, useTexture } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { hardware, blackCasing } from "@/components/home/hardware";
import { screenGeometry } from "@/components/home/screen-geometry";
import { usePalette, useScreenTexture, type Palette } from "@/components/home/scene-textures";
import { STATIONS, cameraPose, type AboutId } from "./about-data";

type Props = {
  active: AboutId | null; mobile: boolean; reduced: boolean; paused: boolean; exiting: boolean;
  yaw: number; avatarHover: boolean; avatarImage: string | null;
  anchors: RefObject<Partial<Record<AboutId, HTMLLIElement>>>;
  eventSource: RefObject<HTMLDivElement | null>;
  onHover: (id: AboutId | null) => void; onSelect: (id: AboutId) => void;
  onReady: () => void; onFail: () => void;
};

function DeviceModel({ url, texture }: { url: string; texture: THREE.Texture }) {
  const { scene } = useGLTF(url, false, true);
  const prepared = useMemo(() => {
    const object = scene.clone(true);
    const casing = blackCasing();
    const screen = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
    const geometries: THREE.BufferGeometry[] = [];
    object.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      child.material = casing;
      if (child.name === "crt_monitor") {
        child.geometry = screenGeometry(child.geometry);
        geometries.push(child.geometry);
        child.material = [casing, screen];
      }
    });
    const bounds = new THREE.Box3().setFromObject(object);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    object.position.set(-center.x, -bounds.min.y, -center.z);
    const normalized = new THREE.Group();
    normalized.scale.setScalar(1 / Math.max(size.x, size.y, size.z));
    normalized.add(object);
    return { object: normalized, dispose: () => { casing.dispose(); screen.dispose(); geometries.forEach((g) => g.dispose()); } };
  }, [scene, texture]);
  useEffect(() => () => prepared.dispose(), [prepared]);
  return <primitive object={prepared.object} dispose={null} />;
}

function Hardware({ kind, texture }: { kind: "panel" | "rack"; texture: THREE.Texture }) {
  const prepared = useMemo(() => hardware(kind, texture), [kind, texture]);
  useEffect(() => () => prepared.dispose(), [prepared]);
  return <primitive object={prepared.object} dispose={null} />;
}

function SpriteAvatar({ url }: { url: string }) {
  const texture = useTexture(url);
  useEffect(() => { texture.colorSpace = THREE.SRGBColorSpace; texture.needsUpdate = true; }, [texture]);
  const image = texture.image as HTMLImageElement;
  const aspect = image.width / image.height;
  const height = Math.min(2.5, 2.3 / aspect);
  return <mesh>
    <planeGeometry args={[height * aspect, height]} />
    <meshBasicMaterial map={texture} transparent alphaTest={0.1} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
  </mesh>;
}

function Cables({ reduced, paused, mobile, palette }: Pick<Props, "reduced" | "paused" | "mobile"> & { palette: Palette }) {
  const root = useRef<THREE.Group>(null);
  const elapsed = useRef(0);
  const cables = useMemo(() => Array.from({ length: mobile ? 10 : 24 }, (_, index) => {
    const station = STATIONS[index % STATIONS.length];
    const x = mobile ? (index % 2 ? 1.5 : -1.5) : station.position[0];
    const end = new THREE.Vector3(x + index * 0.012, mobile ? 0.5 : station.position[1] + 0.2, mobile ? -1.3 : station.position[2] - 0.45);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3((index - 12) * 0.14, 10 + index % 3, -2.5),
      new THREE.Vector3(x * 0.6 + Math.sin(index * 2.399) * 0.55, 5.6, -1.9),
      new THREE.Vector3(x - 0.2, end.y + 1.5, end.z - 0.25), end
    ]);
    return new THREE.TubeGeometry(curve, mobile ? 36 : 64, 0.005 + index % 3 * 0.0015, 4, false);
  }), [mobile]);
  useEffect(() => () => cables.forEach((geometry) => geometry.dispose()), [cables]);
  useFrame((_, delta) => {
    if (!root.current || paused || reduced) return;
    elapsed.current += Math.min(delta, 0.05);
    root.current.children.forEach((child, index) => {
      // O topo fica fora do quadro; o balanço sutil preserva a conexão visual com os aparelhos.
      child.rotation.z = Math.sin(elapsed.current * 0.5 + index * 2.399) * 0.004;
    });
  });
  return <group ref={root}>{cables.map((geometry, index) => <mesh key={index} geometry={geometry} raycast={() => null}>
    <meshStandardMaterial color={index === 3 ? palette.red : index % 3 ? palette.ink : palette.gray} roughness={0.8} />
  </mesh>)}</group>;
}

function Snow({ paused, mobile, color }: { paused: boolean; mobile: boolean; color: string }) {
  const points = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const values = new Float32Array((mobile ? 40 : 120) * 3);
    for (let i = 0; i < values.length / 3; i++) values.set([
      Math.sin(i * 127.1) * 4.5, ((i * 0.618) % 1) * 7, Math.cos(i * 311.7) * 3
    ], i * 3);
    return values;
  }, [mobile]);
  useFrame((_, delta) => {
    if (paused) return;
    const attribute = points.current?.geometry.getAttribute("position");
    if (!attribute) return;
    for (let i = 0; i < attribute.count; i++) {
      const y = attribute.getY(i) - Math.min(delta, 0.05) * (0.09 + i % 3 * 0.03);
      attribute.setY(i, y < 0 ? 7 : y);
    }
    attribute.needsUpdate = true;
  });
  return <points ref={points} raycast={() => null}><bufferGeometry><bufferAttribute attach="attributes-position" args={[positions, 3]} /></bufferGeometry>
    <PointMaterial transparent color={color} size={0.025} opacity={0.6} depthWrite={false} />
  </points>;
}

function Stage(props: Props & { palette: Palette }) {
  const { camera, pointer, size, invalidate, gl } = useThree();
  const avatar = useRef<THREE.Group>(null);
  const elapsed = useRef(0);
  const exit = useRef(0);
  const hover = useRef(0);
  const projection = useMemo(() => new THREE.Vector3(), []);
  const texture = useScreenTexture();
  const logo = useTexture("/logo-red.png");
  useEffect(() => { props.onReady(); }, [props.onReady]);
  useEffect(() => { invalidate(); }, [props.active, props.yaw, props.avatarHover, props.reduced, props.paused, props.mobile, invalidate]);
  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextlost", props.onFail);
    return () => canvas.removeEventListener("webglcontextlost", props.onFail);
  }, [gl, props.onFail]);
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!props.paused && !props.reduced) elapsed.current += dt;
    if (props.exiting && !props.reduced) exit.current = Math.min(1, exit.current + dt / 0.52);
    else exit.current = 0;
    const pose = cameraPose(elapsed.current, exit.current, props.mobile, props.reduced);
    const moving = !props.reduced && !props.paused;
    if (!props.paused || props.exiting || props.reduced)
      camera.position.set(moving && !props.mobile ? THREE.MathUtils.damp(camera.position.x, pointer.x * 0.22, 4, dt) : 0,
        pose.y + (moving ? pointer.y * 0.08 : 0), pose.z);
    camera.lookAt(0, props.mobile ? 1.95 : 1.65, 0);
    camera.updateMatrixWorld();
    if (avatar.current) {
      if (!props.paused || props.reduced) avatar.current.position.y = 2.45 + (moving ? Math.sin(elapsed.current * 1.4) * 0.045 : 0);
      const target = props.yaw + (moving && !props.mobile ? pointer.x * 0.16 : 0);
      avatar.current.rotation.y = moving ? THREE.MathUtils.damp(avatar.current.rotation.y, target, 7, dt) : target;
      if (!props.paused || props.reduced) {
        // Hover no avatar: cresce um pouco no lugar do antigo contorno vermelho.
        hover.current = moving ? THREE.MathUtils.damp(hover.current, props.avatarHover ? 1 : 0, 10, dt) : 0;
        avatar.current.rotation.x = moving && !props.mobile ? -pointer.y * 0.045 : 0;
        avatar.current.scale.setScalar((moving ? 1 + Math.sin(elapsed.current * 1.4) * 0.007 : 1) * (1 + hover.current * 0.035));
      }
    }
    if (!props.mobile) for (const station of STATIONS) {
      const element = props.anchors.current[station.id];
      if (!element) continue;
      projection.set(station.position[0], station.position[1] - 0.16, station.position[2]).project(camera);
      element.style.left = `${(projection.x * 0.5 + 0.5) * size.width}px`;
      element.style.top = `${(-projection.y * 0.5 + 0.5) * size.height}px`;
    }
  });
  function handlers(id: AboutId) {
    return {
      onPointerOver: (event: ThreeEvent<PointerEvent>) => { event.stopPropagation(); if (event.pointerType === "mouse") props.onHover(id); },
      onPointerOut: (event: ThreeEvent<PointerEvent>) => { event.stopPropagation(); if (event.pointerType === "mouse") props.onHover(null); },
      onClick: (event: ThreeEvent<MouseEvent>) => { event.stopPropagation(); props.onSelect(id); }
    };
  }
  return <>
    <fog attach="fog" args={[props.palette.background, 14, 30]} />
    <hemisphereLight args={[props.palette.screen, props.palette.gray, 2.2]} />
    <directionalLight position={[-4, 8, 6]} intensity={2.3} />
    <directionalLight position={[6, 4, -3]} intensity={0.7} />
    <group position={[0, 0, -0.2]}>
      <mesh position={[0, 0.55, 0]}><boxGeometry args={[1.65, 1.1, 1.2]} /><meshStandardMaterial color="#202020" roughness={0.86} /></mesh>
      <mesh position={[0, 1.1, 0]}><boxGeometry args={[1.85, 0.08, 1.4]} /><meshStandardMaterial color="#202020" roughness={0.86} /></mesh>
      <mesh position={[0, 0.65, 0.606]}><planeGeometry args={[0.65, 0.65]} /><meshBasicMaterial map={logo} transparent toneMapped={false} /></mesh>
    </group>
    <group ref={avatar} position={[0, 2.45, 0]}>
      {props.avatarImage ? <SpriteAvatar url={props.avatarImage} /> : null}
    </group>
    {[-1, 1].map((side) => <group key={side} position={[side * (props.mobile ? 2.3 : 3.4), 0, -2]} scale={3.7} rotation-y={side * -0.12}>
      <Hardware kind="rack" texture={texture} />
    </group>)}
    {!props.mobile ? STATIONS.map((station) => <group key={station.id} position={station.position} rotation={station.rotation} scale={station.size} {...handlers(station.id)}>
      {station.model === "panel" ? <Hardware kind="panel" texture={texture} />
        : <DeviceModel url={station.model} texture={texture} />}
      {props.active === station.id ? <mesh position={[0, -0.025, 0]} rotation-x={-Math.PI / 2} raycast={() => null}>
        <ringGeometry args={[0.54, 0.55, 48]} /><meshBasicMaterial color={props.palette.red} side={THREE.DoubleSide} />
      </mesh> : null}
    </group>) : null}
    <Cables reduced={props.reduced} paused={props.paused} mobile={props.mobile} palette={props.palette} />
    {!props.reduced ? <Snow paused={props.paused} mobile={props.mobile} color={props.palette.dust} /> : null}
    <mesh rotation-x={-Math.PI / 2} position-y={-0.03} raycast={() => null}><planeGeometry args={[100, 100]} /><meshBasicMaterial color={props.palette.background} /></mesh>
    <ContactShadows position={[0, 0.005, 0]} scale={14} resolution={props.mobile ? 256 : 512} blur={2.5} far={4.5}
      opacity={0.38} color={props.palette.ink} frames={props.reduced ? 1 : Infinity} />
  </>;
}

export default function AboutScene(props: Props) {
  const palette = usePalette();
  return <Canvas className="about-canvas" eventSource={props.eventSource as RefObject<HTMLDivElement>} eventPrefix="client"
    dpr={[1, props.mobile ? 1.5 : 1.75]} flat camera={{ fov: 30, near: 0.1, far: 80, position: [0, 1.4, 15] }}
    frameloop={props.reduced || (props.paused && !props.exiting) ? "demand" : "always"}
    gl={{ antialias: true, powerPreference: "high-performance" }} aria-hidden="true"
    onCreated={({ gl, events }) => {
      events.compute = (event, state) => {
        const rect = gl.domElement.getBoundingClientRect();
        state.pointer.set((event.clientX - rect.left) / state.size.width * 2 - 1, -(event.clientY - rect.top) / state.size.height * 2 + 1);
        state.raycaster.setFromCamera(state.pointer, state.camera);
        state.raycaster.layers.set(0);
        if (event.target instanceof Element && event.target.closest("a, button, input")) state.raycaster.layers.disableAll();
      };
    }}>
    <color attach="background" args={[palette.background]} />
    <Suspense fallback={null}><Stage {...props} palette={palette} /></Suspense>
  </Canvas>;
}
