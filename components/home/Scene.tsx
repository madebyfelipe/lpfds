"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Clone, ContactShadows, Outlines, PointMaterial, useGLTF, useTexture } from "@react-three/drei";
import { createContext, Suspense, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { CABLES, OBJECTS, RUBBLE, type HubObject, type SectionId } from "./hub-data";
import { screenGeometry } from "./screen-geometry";
import { blackCasing, hardware, screenMaterial } from "./hardware";
import { dropOffset, MOBILE_CABLE_COUNT } from "./motion";

type SceneProps = {
  active: SectionId | null;
  disabled: ReadonlySet<SectionId>;
  reducedMotion: boolean;
  mobile: boolean;
  paused: boolean;
  exiting: SectionId | null;
  eventSource: React.RefObject<HTMLElement | null>;
  onHover: (id: SectionId | null) => void;
  onSelect: (id: SectionId, touch: boolean) => void;
  onReady: () => void;
  onFail: () => void;
};
type Palette = { background: string; ink: string; gray: string; dust: string; red: string; screen: string };

function createMotion() {
  return {
    time: { value: 0 }, elapsed: 0, reduced: false, paused: false, mobile: false,
    pieces: new Map<string, THREE.Group>(), orbit: new THREE.Vector2(), dragged: false,
    touch: false, exit: null as SectionId | null, exitProgress: 0
  };
}
const Motion = createContext<ReturnType<typeof createMotion>>(null!);

function Clock({ eventSource }: Pick<SceneProps, "eventSource">) {
  const motion = useContext(Motion);
  const { gl } = useThree();
  useEffect(() => {
    const canvas = gl.domElement;
    const source = eventSource.current;
    if (!source) return;
    let pointerId: number | null = null;
    let x = 0, y = 0;
    const down = (event: PointerEvent) => {
      if (event.target instanceof Element && event.target.closest("a, button, [aria-disabled]")) return;
      const rect = canvas.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) return;
      motion.touch = event.pointerType !== "mouse";
      motion.dragged = false;
      if (!motion.touch) return;
      pointerId = event.pointerId;
      x = event.clientX; y = event.clientY;
    };
    const move = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      const dx = event.clientX - x, dy = event.clientY - y;
      if (Math.abs(dx) + Math.abs(dy) > 8) motion.dragged = true;
      if (!motion.dragged || motion.reduced || motion.paused) return;
      motion.orbit.x = THREE.MathUtils.clamp(motion.orbit.x + dx * 0.002, -0.65, 0.65);
      motion.orbit.y = THREE.MathUtils.clamp(motion.orbit.y - dy * 0.002, -0.3, 0.3);
      x = event.clientX; y = event.clientY;
    };
    const up = () => { pointerId = null; };
    source.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      source.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [gl, motion, eventSource]);
  useFrame((_, delta) => {
    if (motion.exit && !motion.reduced) motion.exitProgress = Math.min(1, motion.exitProgress + Math.min(delta, 0.05) / 0.52);
    else motion.exitProgress = 0;
    if (motion.reduced || motion.paused) return;
    motion.elapsed += Math.min(delta, 0.05);
    motion.time.value = motion.elapsed;
  }, -3);
  return null;
}

function readPalette(): Palette {
  const css = getComputedStyle(document.documentElement);
  const token = (name: string) => css.getPropertyValue(name).trim();
  return {
    background: token("--cream"), ink: token("--scene-ink"), gray: token("--scene-gray"),
    dust: token("--gray-300"), red: token("--red-ink"), screen: token("--scene-screen")
  };
}

function usePalette() {
  const [palette, setPalette] = useState(readPalette);
  useEffect(() => {
    const sync = () => setPalette(readPalette());
    window.addEventListener("mbf-theme", sync);
    return () => window.removeEventListener("mbf-theme", sync);
  }, []);
  return palette;
}

const MODELS = [...new Set(OBJECTS.map((item) => item.model))].filter((model) => model.startsWith("/"));
for (const model of MODELS) useGLTF.preload(model, false, true);

/** Preserva bege pouco saturado; adesivos, LEDs e texturas coloridas ficam cinza. */
function neutralize(material: THREE.MeshStandardMaterial, gray: boolean, gain: number) {
  material.roughnessMap = null;
  material.metalnessMap = null;
  material.roughness = 0.86;
  material.metalness = 0;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGray = { value: gray ? 1 : 0 };
    shader.uniforms.uGain = { value: gain };
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "uniform float uGray;\nuniform float uGain;\nvoid main() {")
      .replace("#include <map_fragment>", [
        "#include <map_fragment>",
        "float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));",
        "bool beige = diffuseColor.r >= diffuseColor.g && diffuseColor.g >= diffuseColor.b && diffuseColor.r - diffuseColor.b < 0.18;",
        "diffuseColor.rgb = mix(diffuseColor.rgb, vec3(lum), (beige ? uGray : 1.0)) * uGain;"
      ].join("\n"));
  };
  material.customProgramCacheKey = () => "mbf-neutral";
}

/** A mesma textura clara em todas as telas, inclusive no tema escuro. */
function useScreenTexture() {
  const logo = useTexture("/logo-red.png");
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 768;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Não foi possível montar a textura das telas.");
    ctx.fillStyle = "#f6f6f6";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#dcdcdc";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= 1024; x += 64) { ctx.moveTo(x, 0); ctx.lineTo(x, 768); }
    for (let y = 0; y <= 768; y += 64) { ctx.moveTo(0, y); ctx.lineTo(1024, y); }
    ctx.stroke();
    const img = logo.image as HTMLImageElement;
    const scale = Math.min(300 / img.width, 220 / img.height);
    const width = img.width * scale;
    const height = img.height * scale;
    ctx.drawImage(img, (1024 - width) / 2, (768 - height) / 2, width, height);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }, [logo]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

function Model({ model, texture, active, disabled, onHover, onSelect, outline }: {
  model: string;
  texture: THREE.Texture;
  outline: string;
} & Pick<SceneProps, "active" | "disabled" | "onHover" | "onSelect">) {
  const motion = useContext(Motion);
  const { scene } = useGLTF(model, false, true);
  const items = OBJECTS.filter((item) => item.model === model);
  const gray = items[0].gray ?? false;
  const gain = items[0].gain ?? 1;
  const prepared = useMemo(() => {
    const source = scene.clone(true);
    const materials: THREE.Material[] = [];
    const geometries: THREE.BufferGeometry[] = [];
    const screen = screenMaterial(texture, motion.time);
    materials.push(screen);
    source.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const originals = Array.isArray(child.material) ? child.material : [child.material];
      const copies = originals.map((original: THREE.MeshStandardMaterial) => {
        const dark = model.includes("crt") || model.includes("gato-tower");
        const copy = dark ? blackCasing() : original.clone();
        if (!dark) neutralize(copy, gray, gain);
        materials.push(copy);
        return copy;
      });
      child.material = copies.length === 1 ? copies[0] : copies;
      if (child.name === "crt_monitor") {
        child.geometry = screenGeometry(child.geometry);
        child.material = [copies[0], screen];
        geometries.push(child.geometry);
      }
    });
    source.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(source);
    const center = box.getCenter(new THREE.Vector3());
    const dims = box.getSize(new THREE.Vector3());
    const scale = 1 / Math.max(dims.x, dims.y, dims.z);
    const normalized = new THREE.Group();
    const offset = new THREE.Group();
    offset.position.set(-center.x, -box.min.y, -center.z);
    offset.add(source);
    normalized.scale.setScalar(scale);
    normalized.add(offset);

    if (model === "/models/crt.glb") {
      // TODO(visual): validar o recorte da tela Polyy; o Gato usa os próprios triângulos do vidro.
      const display = new THREE.Mesh(new THREE.PlaneGeometry(dims.x * 0.67, dims.y * 0.49), screen);
      display.position.set(center.x, box.min.y + dims.y * 0.57, box.max.z + 0.002);
      offset.add(display);
      geometries.push(display.geometry);
    }
    return { object: normalized, materials, geometries };
  }, [scene, model, texture, gray, gain, motion]);
  useEffect(() => () => {
    prepared.materials.forEach((material) => material.dispose());
    prepared.geometries.forEach((geometry) => geometry.dispose());
  }, [prepared]);

  return items.map((item) => (
    <Piece key={item.id} item={item} object={prepared.object}
      lit={active === item.section} inert={disabled.has(item.section)}
      outline={outline} onHover={onHover} onSelect={onSelect} />
  ));
}

function Hardware({ kind, texture, ...props }: { kind: "panel" | "rack"; texture: THREE.Texture } & Pick<SceneProps, "active" | "disabled" | "onHover" | "onSelect"> & { outline: string }) {
  const motion = useContext(Motion);
  const prepared = useMemo(() => hardware(kind, texture, motion.time), [kind, texture, motion]);
  useEffect(() => () => prepared.dispose(), [prepared]);
  return OBJECTS.filter((item) => item.model === kind).map((item) => (
    <Piece key={item.id} item={item} object={prepared.object} lit={props.active === item.section}
      inert={props.disabled.has(item.section)} outline={props.outline} onHover={props.onHover} onSelect={props.onSelect} />
  ));
}

function Piece({ item, object, lit, inert, outline, onHover, onSelect }: {
  item: HubObject;
  object: THREE.Group;
  lit: boolean;
  inert: boolean;
  outline: string;
} & Pick<SceneProps, "onHover" | "onSelect">) {
  const motion = useContext(Motion);
  const root = useRef<THREE.Group>(null);
  const lift = useRef(0);
  const index = OBJECTS.indexOf(item);
  useLayoutEffect(() => {
    if (root.current) motion.pieces.set(item.id, root.current);
    return () => { motion.pieces.delete(item.id); };
  }, [item.id, motion]);
  useFrame((_, delta) => {
    if (!root.current) return;
    if (motion.reduced) {
      root.current.position.set(...item.position);
      root.current.rotation.set(0, 0, 0);
      return;
    }
    if (motion.paused) return;
    lift.current = THREE.MathUtils.damp(lift.current, lit ? 1 : 0, 8, Math.min(delta, 0.05));
    root.current.position.y = item.position[1] + dropOffset(motion.elapsed, index, motion.mobile) + lift.current * 0.13;
    root.current.rotation.y = lift.current * 0.045;
    root.current.rotation.z = lift.current * -0.018;
    root.current.updateMatrixWorld(true);
  }, -2);
  const support = useMemo(() => {
    const oriented = new THREE.Group();
    oriented.rotation.set(...item.rotation);
    oriented.scale.set(...(item.stretch ?? [1, 1, 1]).map((n) => n * item.size) as [number, number, number]);
    oriented.add(object.clone(true));
    oriented.updateMatrixWorld(true);
    return -new THREE.Box3().setFromObject(oriented, true).min.y;
  }, [object, item]);
  const handlers = {
    onPointerOver: (event: ThreeEvent<PointerEvent>) => { event.stopPropagation(); if (event.pointerType === "mouse") onHover(item.section); },
    onPointerOut: (event: ThreeEvent<PointerEvent>) => { event.stopPropagation(); if (event.pointerType === "mouse") onHover(null); },
    onClick: (event: ThreeEvent<MouseEvent>) => { event.stopPropagation(); if (!motion.dragged && (motion.touch || !inert)) onSelect(item.section, motion.touch); }
  };

  return (
    <group ref={root} position={item.position} {...handlers}>
      <group position-y={support}>
        <group rotation={item.rotation} scale={(item.stretch ?? [1, 1, 1]).map((n) => n * item.size) as [number, number, number]}>
          <Clone object={object} dispose={null} inject={(child) =>
            child instanceof THREE.Mesh ? <Outlines visible={lit} color={outline} thickness={2.5} /> : null
          } />
        </group>
      </group>
    </group>
  );
}

function Cables({ palette }: { palette: Palette }) {
  const motion = useContext(Motion);
  const cables = useMemo(() => CABLES.slice(0, motion.mobile ? MOBILE_CABLE_COUNT : CABLES.length).map((cable, i) => {
    const geometry = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(cable.points.map((point) => new THREE.Vector3(...point)), false, "centripetal"),
      motion.mobile ? 48 : 80, cable.radius, 4, false);
    const material = new THREE.MeshStandardMaterial({ color: palette[cable.tone], roughness: 0.72 });
    const item = OBJECTS.find((object) => object.id === cable.objectId)!;
    const end = new THREE.Vector3(...cable.points[cable.points.length - 1]);
    const local = end.clone().sub(new THREE.Vector3(...item.position));
    const shift = { value: new THREE.Vector3() };
    const intro = { value: 1 };
    const wind = { value: 0 };
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = motion.time;
      shader.uniforms.uShift = shift;
      shader.uniforms.uIntro = intro;
      shader.uniforms.uWind = wind;
      shader.vertexShader = shader.vertexShader.replace("void main() {", "uniform float uTime;\nuniform vec3 uShift;\nuniform float uIntro;\nuniform float uWind;\nvoid main() {")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          float along = uv.x;
          transformed += uShift * along * along;
          transformed.x += sin(along * 3.14159265) * sin(uTime * ${(0.55 + i * 0.013).toFixed(3)} + ${(i * 2.399).toFixed(3)}) * uWind;
          transformed.z += sin(along * 3.14159265) * cos(uTime * 0.43 + ${i.toFixed(1)}) * uWind * 0.4;
          transformed.y = mix(${cable.points[0][1].toFixed(1)}, transformed.y, uIntro);`);
    };
    material.customProgramCacheKey = () => `mbf-cable-${i}`;
    return { cable, geometry, material, end, local, shift, intro, wind };
  }), [motion, motion.mobile, palette]);
  useEffect(() => () => cables.forEach(({ geometry, material }) => { geometry.dispose(); material.dispose(); }), [cables]);
  useFrame(() => {
    for (let i = 0; i < cables.length; i++) {
      const cable = cables[i];
      const piece = motion.pieces.get(cable.cable.objectId);
      if (piece) cable.shift.value.copy(cable.local).applyMatrix4(piece.matrixWorld).sub(cable.end);
      cable.intro.value = motion.reduced ? 1 : 1 - Math.pow(1 - Math.min(1, Math.max(0, (motion.elapsed - i * 0.012) / (motion.mobile ? 0.6 : 1.15))), 3);
      cable.wind.value = motion.reduced ? 0 : 0.065;
    }
  }, -1);
  return cables.map(({ geometry, material }, i) => <mesh key={i} geometry={geometry} material={material} frustumCulled={false} raycast={() => null} />);
}

function Dust({ color }: { color: string }) {
  const motion = useContext(Motion);
  const ref = useRef<THREE.Points>(null);
  const count = motion.mobile ? 44 : 160;
  const positions = useMemo(() => {
    const values = new Float32Array(count * 3);
    let seed = 7;
    const random = () => ((seed = seed * 16807 % 2147483647) / 2147483647);
    for (let i = 0; i < count; i++) values.set([-5 + random() * 10, random() * 6, -3 + random() * 6], i * 3);
    return values;
  }, [count]);
  const material = useRef<THREE.PointsMaterial>(null);
  useFrame((_, delta) => {
    if (motion.paused || motion.reduced) return;
    const pos = ref.current?.geometry.getAttribute("position");
    if (!pos) return;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) - Math.min(delta, 0.05) * (0.1 + i % 3 * 0.04);
      pos.setY(i, y < 0 ? 6 : y);
      pos.setX(i, pos.getX(i) + Math.sin(motion.elapsed * 0.45 + i) * Math.min(delta, 0.05) * 0.035);
    }
    pos.needsUpdate = true;
    if (material.current) material.current.opacity = 0.48 + Math.sin(motion.elapsed * 1.8) * 0.16;
  });
  return (
    <points ref={ref} raycast={() => null}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions, 3]} /></bufferGeometry>
      <PointMaterial ref={material} transparent color={color} size={0.034} sizeAttenuation depthWrite={false} opacity={0.65} />
    </points>
  );
}

/** Enquadra só os aparelhos; os cabos continuam além do topo da tela. */
function Rig({ stack, reducedMotion, fog }: {
  stack: React.RefObject<THREE.Group | null>; reducedMotion: boolean; fog: string;
}) {
  const { camera: rawCamera, size, pointer, scene, invalidate } = useThree();
  const camera = rawCamera as THREE.PerspectiveCamera;
  const base = useRef(new THREE.Vector3());
  const look = useRef(new THREE.Vector3());
  const aim = useRef(new THREE.Vector3());
  const destination = useRef(new THREE.Vector3());
  const bounds = useRef<THREE.Box3 | null>(null);
  const motion = useContext(Motion);
  useLayoutEffect(() => {
    if (!stack.current) return;
    stack.current.updateWorldMatrix(true, true);
    const box = bounds.current ?? (bounds.current = new THREE.Box3().setFromObject(stack.current));
    look.current.copy(box.getCenter(new THREE.Vector3()));
    const wide = !motion.mobile;
    const width = wide ? 0.64 : 1.58;
    const height = wide ? 0.66 : 0.82;
    // Olho baixo, mirando acima da linha do chão, sem vista de cima da pilha.
    const dir = new THREE.Vector3(0.09, -0.095, 1).normalize();
    const corners = Array.from({ length: 8 }, (_, i) => new THREE.Vector3(
      i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z
    ));
    camera.clearViewOffset();
    camera.aspect = size.width / size.height;
    camera.updateProjectionMatrix();
    let distance = 16;
    for (let i = 0; i < 6; i++) {
      camera.position.copy(look.current).addScaledVector(dir, distance);
      camera.lookAt(look.current);
      camera.updateMatrixWorld(true);
      let factor = 0;
      for (const corner of corners) {
        const p = corner.clone().project(camera);
        factor = Math.max(factor, Math.abs(p.x) / width, Math.abs(p.y) / height);
      }
      distance *= factor;
    }
    base.current.copy(look.current).addScaledVector(dir, distance);
    camera.position.copy(base.current);
    const intro = reducedMotion ? 0 : Math.pow(1 - Math.min(1, motion.elapsed / (motion.mobile ? 0.85 : 1.6)), 3);
    camera.position.y -= intro * 2.2;
    aim.current.copy(look.current);
    aim.current.y -= intro * 1.3;
    camera.lookAt(aim.current);
    camera.setViewOffset(size.width, size.height, wide ? -size.width * 0.16 : size.width * 0.1, -size.height * 0.09, size.width, size.height);
    camera.updateProjectionMatrix();
    scene.fog = new THREE.Fog(fog, distance * 1.12, distance * 2.8);
    invalidate();
    return () => { scene.fog = null; };
  }, [camera, size.width, size.height, stack, scene, fog, invalidate, reducedMotion, motion, motion.mobile]);
  useFrame((_, delta) => {
    if (reducedMotion || (motion.paused && !motion.exit)) return;
    const dt = Math.min(delta, 0.05);
    const intro = Math.pow(1 - Math.min(1, motion.elapsed / (motion.mobile ? 0.85 : 1.6)), 3);
    const horizontal = motion.mobile ? motion.orbit.x : pointer.x * 0.35;
    const vertical = motion.mobile ? motion.orbit.y : pointer.y * 0.16;
    destination.current.copy(base.current);
    destination.current.x += horizontal + Math.sin(motion.elapsed * 0.27) * 0.045;
    destination.current.y += vertical + Math.sin(motion.elapsed * 0.38) * 0.035 - intro * 2.2;
    aim.current.copy(look.current);
    aim.current.y -= intro * 1.3;
    if (motion.exit) {
      let count = 0;
      aim.current.set(0, 0, 0);
      for (const item of OBJECTS) {
        if (item.section !== motion.exit) continue;
        const piece = motion.pieces.get(item.id);
        if (!piece) continue;
        aim.current.add(piece.position);
        aim.current.y += item.size * 0.45;
        count++;
      }
      if (count) aim.current.multiplyScalar(1 / count);
      else aim.current.copy(look.current);
      const progress = 1 - Math.pow(1 - motion.exitProgress, 3);
      destination.current.lerp(aim.current, progress * 0.72);
    }
    camera.position.lerp(destination.current, 1 - Math.exp(-4 * dt));
    camera.lookAt(aim.current);
  });
  return null;
}

function Stage(props: SceneProps & { palette: Palette }) {
  const stack = useRef<THREE.Group>(null);
  const texture = useScreenTexture();
  useEffect(() => { props.onReady(); }, [props.onReady]);
  return (
    <>
      <Clock eventSource={props.eventSource} />
      <group ref={stack}>
        {(["panel", "rack"] as const).map((kind) => <Hardware key={kind} kind={kind} texture={texture}
          outline={props.palette.red} active={props.active} disabled={props.disabled} onHover={props.onHover} onSelect={props.onSelect} />)}
        {MODELS.map((model) => <Model key={model} model={model} texture={texture} outline={props.palette.red}
          active={props.active} disabled={props.disabled} onHover={props.onHover} onSelect={props.onSelect} />)}
      </group>
      <Cables palette={props.palette} />
      {RUBBLE.map((rock, i) => (
        <mesh key={i} position={rock.position} rotation={rock.rotation} raycast={() => null}>
          <boxGeometry args={[rock.size * 1.4, rock.size * 0.7, rock.size]} />
          <meshStandardMaterial color={i % 3 ? props.palette.gray : props.palette.screen} roughness={1} />
        </mesh>
      ))}
      {props.reducedMotion ? null : <Dust color={props.palette.dust} />}
      <ContactShadows position={[0, 0.004, 0]} scale={16} resolution={props.mobile ? 256 : 512} blur={2.5} far={4.5}
        opacity={0.38} color={props.palette.ink} frames={props.reducedMotion ? 1 : Infinity} />
      <Rig stack={stack} reducedMotion={props.reducedMotion} fog={props.palette.background} />
    </>
  );
}

export default function Scene(props: SceneProps) {
  const palette = usePalette();
  const [motion] = useState(createMotion);
  motion.reduced = props.reducedMotion;
  motion.paused = props.paused;
  motion.mobile = props.mobile;
  motion.exit = props.exiting;
  return (
    <Canvas className="hub-canvas" style={{ position: "absolute", inset: 0 }} eventSource={props.eventSource as React.RefObject<HTMLElement>}
      eventPrefix="client" dpr={[1, props.mobile ? 1.5 : 1.75]} flat
      gl={{ antialias: true, powerPreference: "high-performance" }}
      camera={{ fov: 30, near: 0.1, far: 140, position: [0, 0.65, 18] }}
      frameloop={props.reducedMotion || (props.paused && !props.exiting) ? "demand" : "always"}
      onCreated={({ gl, events }) => {
        // clientX/Y precisam ser relativos ao canvas, que fica abaixo do cabeçalho no celular.
        events.compute = (event, state) => {
          const rect = gl.domElement.getBoundingClientRect();
          state.pointer.set((event.clientX - rect.left) / state.size.width * 2 - 1, -(event.clientY - rect.top) / state.size.height * 2 + 1);
          state.raycaster.setFromCamera(state.pointer, state.camera);
          state.raycaster.layers.set(0);
          if (event.target instanceof Element && event.target.closest("a, button, [aria-disabled]")) state.raycaster.layers.disableAll();
        };
        gl.domElement.addEventListener("webglcontextlost", props.onFail, { once: true });
      }} aria-hidden="true">
      <color attach="background" args={[palette.background]} />
      <hemisphereLight args={[palette.screen, palette.gray, 2.2]} />
      <directionalLight position={[-4, 8, 6]} intensity={2.3} />
      <directionalLight position={[6, 4, -3]} intensity={0.7} />
      <mesh rotation-x={-Math.PI / 2} raycast={() => null}>
        <planeGeometry args={[200, 200]} /><meshBasicMaterial color={palette.background} />
      </mesh>
      <Motion.Provider value={motion}><Suspense fallback={null}><Stage {...props} palette={palette} /></Suspense></Motion.Provider>
    </Canvas>
  );
}
