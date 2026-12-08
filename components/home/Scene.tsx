"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Clone, ContactShadows, PerformanceMonitor, useGLTF } from "@react-three/drei";
import { createContext, Suspense, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { CABLES, OBJECTS, RUBBLE, type HubObject, type SectionId } from "./hub-data";
import { screenGeometry } from "./screen-geometry";
import { blackCasing, hardware, mergeByMaterial, screenMaterial } from "./hardware";
import { dropOffset, easeInOutCubic, ENTER_DOLLY, MOBILE_CABLE_COUNT, SHADOW_FRAMES, spring } from "./motion";
import { Particles } from "./Particles";
import { usePalette, useScreenTexture, type Palette } from "./scene-textures";

type SceneProps = {
  active: SectionId | null;
  disabled: ReadonlySet<SectionId>;
  reducedMotion: boolean;
  mobile: boolean;
  paused: boolean;
  /** Id do aparelho em que a câmera está entrando. */
  exiting: string | null;
  /** Volta de uma seção: começa dentro deste aparelho e recua. */
  returnFrom: string | null;
  eventSource: React.RefObject<HTMLElement | null>;
  onHover: (id: SectionId | null) => void;
  onSelect: (id: SectionId, objectId: string) => void;
  onReady: () => void;
  onFail: () => void;
};

function createMotion(returnFrom: string | null) {
  return {
    // Na volta, a pilha já está assentada: pula a queda e parte de dentro da tela.
    time: { value: 0 }, elapsed: returnFrom ? 3 : 0, reduced: false, paused: false, mobile: false,
    pieces: new Map<string, THREE.Group>(), orbit: new THREE.Vector2(), dragged: false,
    touch: false, exit: null as string | null, focus: returnFrom, exitProgress: returnFrom ? 1 : 0,
    /** Velocidade suavizada do ponteiro (NDC/s): empurra partículas e balança as peças. */
    velocity: new THREE.Vector2(), last: new THREE.Vector2(), hasLast: false,
    /** Mesma velocidade, curta e limitada, como uniforme das telas. */
    nudge: { value: new THREE.Vector2() }
  };
}
type Motion = ReturnType<typeof createMotion>;
const MotionContext = createContext<Motion>(null!);

function Clock({ eventSource }: Pick<SceneProps, "eventSource">) {
  const motion = useContext(MotionContext);
  const { gl } = useThree();
  const target = useMemo(() => new THREE.Vector2(), []);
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
  useFrame(({ pointer }, delta) => {
    const dt = Math.min(delta, 0.05);
    // Avança até a tela na entrada; recua sozinho na volta (bfcache ou retorno de seção).
    if (motion.reduced) motion.exitProgress = 0;
    else if (motion.exit) {
      motion.focus = motion.exit;
      motion.exitProgress = Math.min(1, motion.exitProgress + dt / ENTER_DOLLY);
    } else motion.exitProgress = Math.max(0, motion.exitProgress - dt / 0.85);
    if (motion.reduced || motion.paused) return;
    motion.elapsed += dt;
    motion.time.value = motion.elapsed;
    // Velocidade do ponteiro: sobe rápido com o gesto e cai sozinha quando ele para.
    if (dt > 0) {
      if (motion.hasLast) target.set((pointer.x - motion.last.x) / dt, (pointer.y - motion.last.y) / dt).clampLength(0, 4);
      else target.set(0, 0);
      motion.last.copy(pointer);
      motion.hasLast = true;
      motion.velocity.lerp(target, 1 - Math.exp(-9 * dt));
      motion.nudge.value.lerp(motion.velocity.clone().multiplyScalar(0.25).clampLength(0, 1), 1 - Math.exp(-6 * dt));
    }
  }, -3);
  return null;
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

function Model({ model, texture, active, disabled, onHover, onSelect }: {
  model: string;
  texture: THREE.Texture;
} & Pick<SceneProps, "active" | "disabled" | "onHover" | "onSelect">) {
  const motion = useContext(MotionContext);
  const { scene } = useGLTF(model, false, true);
  const items = OBJECTS.filter((item) => item.model === model);
  const gray = items[0].gray ?? false;
  const gain = items[0].gain ?? 1;
  const prepared = useMemo(() => {
    const source = scene.clone(true);
    const materials: THREE.Material[] = [];
    const geometries: THREE.BufferGeometry[] = [];
    const screen = screenMaterial(texture, motion.time, motion.nudge);
    materials.push(screen);
    const dark = model.includes("crt") || model.includes("gato-tower");
    const casing = dark ? blackCasing() : null;
    if (casing) materials.push(casing);
    // Uma cópia por material original: malhas que dividiam material continuam dividindo.
    const copies = new Map<THREE.Material, THREE.Material>();
    const copyOf = (original: THREE.MeshStandardMaterial) => {
      if (casing) return casing;
      let copy = copies.get(original);
      if (!copy) {
        const clone = original.clone();
        neutralize(clone, gray, gain);
        copies.set(original, clone);
        materials.push(clone);
        copy = clone;
      }
      return copy;
    };
    source.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const originals = Array.isArray(child.material) ? child.material : [child.material];
      const mapped = originals.map((original: THREE.MeshStandardMaterial) => copyOf(original));
      child.material = mapped.length === 1 ? mapped[0] : mapped;
      if (child.name === "crt_monitor") {
        child.geometry = screenGeometry(child.geometry);
        child.material = [mapped[0], screen];
        geometries.push(child.geometry);
      }
    });
    geometries.push(...mergeByMaterial(source));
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
      onHover={onHover} onSelect={onSelect} />
  ));
}

function Hardware({ kind, texture, ...props }: { kind: "panel" | "rack"; texture: THREE.Texture } & Pick<SceneProps, "active" | "disabled" | "onHover" | "onSelect">) {
  const motion = useContext(MotionContext);
  const prepared = useMemo(() => hardware(kind, texture, motion.time, motion.nudge), [kind, texture, motion]);
  useEffect(() => () => prepared.dispose(), [prepared]);
  return OBJECTS.filter((item) => item.model === kind).map((item) => (
    <Piece key={item.id} item={item} object={prepared.object} lit={props.active === item.section}
      inert={props.disabled.has(item.section)} onHover={props.onHover} onSelect={props.onSelect} />
  ));
}

function Piece({ item, object, lit, inert, onHover, onSelect }: {
  item: HubObject;
  object: THREE.Group;
  lit: boolean;
  inert: boolean;
} & Pick<SceneProps, "onHover" | "onSelect">) {
  const motion = useContext(MotionContext);
  const root = useRef<THREE.Group>(null);
  const springs = useMemo(() => ({
    lift: { x: 0, v: 0 }, lean: { x: 0, v: 0 }, tilt: { x: 0, v: 0 }, sway: { x: 0, v: 0 }, bob: { x: 0, v: 0 }
  }), []);
  const index = OBJECTS.indexOf(item);
  useLayoutEffect(() => {
    if (root.current) motion.pieces.set(item.id, root.current);
    return () => { motion.pieces.delete(item.id); };
  }, [item.id, motion]);
  useFrame(({ pointer }, delta) => {
    if (!root.current) return;
    if (motion.reduced) {
      root.current.position.set(...item.position);
      root.current.rotation.set(0, 0, 0);
      return;
    }
    if (motion.paused) return;
    // Aceso: sobe com um leve quique e se inclina para o cursor.
    const lift = spring(springs.lift, lit ? 1 : 0, delta, 160, 15);
    const follow = lit && !motion.mobile;
    const lean = spring(springs.lean, follow ? pointer.x : 0, delta, 50, 11);
    const tilt = spring(springs.tilt, follow ? pointer.y : 0, delta, 50, 11);
    // Inércia: o gesto do mouse dá um empurrão curto; cada peça volta no próprio ritmo (onda pela pilha).
    const weight = 1 / (0.7 + item.size * 0.3);
    const sway = spring(springs.sway, THREE.MathUtils.clamp(-motion.velocity.x * 0.016 * weight, -0.05, 0.05), delta, 70 + (index % 5) * 9, 6.5);
    const bob = spring(springs.bob, THREE.MathUtils.clamp(motion.velocity.y * 0.01 * weight, -0.03, 0.03), delta, 80 + (index % 4) * 8, 7);
    // Respiração depois da queda; amplitude de ~1% da peça para não descolar a pilha.
    const settle = THREE.MathUtils.clamp(motion.elapsed - 1.4 - index * 0.08, 0, 1);
    const phase = motion.elapsed * 0.9 + index * 1.7;
    root.current.position.x = item.position[0] - sway * 0.25;
    root.current.position.y = item.position[1] + dropOffset(motion.elapsed, index, motion.mobile)
      + lift * 0.13 + Math.sin(phase) * 0.011 * settle;
    root.current.rotation.x = -tilt * 0.035 - bob;
    root.current.rotation.y = lift * 0.045 + lean * 0.09;
    root.current.rotation.z = lift * -0.018 + Math.sin(phase * 0.8) * 0.005 * settle + sway;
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
    onClick: (event: ThreeEvent<MouseEvent>) => { event.stopPropagation(); if (!motion.dragged && (motion.touch || !inert)) onSelect(item.section, item.id); }
  };

  return (
    <group ref={root} position={item.position} {...handlers}>
      <group position-y={support}>
        <group rotation={item.rotation} scale={(item.stretch ?? [1, 1, 1]).map((n) => n * item.size) as [number, number, number]}>
          <Clone object={object} dispose={null} />
        </group>
      </group>
    </group>
  );
}

/** Todos os cabos numa malha e num programa: índice do cabo, cor e topo viajam como atributos. */
function Cables({ palette }: { palette: Palette }) {
  const motion = useContext(MotionContext);
  const count = motion.mobile ? MOBILE_CABLE_COUNT : CABLES.length;
  const cables = useMemo(() => {
    const shift = { value: Array.from({ length: count }, () => new THREE.Vector3()) };
    const intro = { value: 0 };
    const wind = { value: 0 };
    const parts = CABLES.slice(0, count).map((cable, i) => {
      const geometry = new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(cable.points.map((point) => new THREE.Vector3(...point)), false, "centripetal"),
        motion.mobile ? 48 : 80, cable.radius, 4, false);
      const n = geometry.getAttribute("position").count;
      const color = new THREE.Color(palette[cable.tone]);
      geometry.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3).map((_, k) => [color.r, color.g, color.b][k % 3]), 3));
      geometry.setAttribute("aCable", new THREE.Float32BufferAttribute(new Float32Array(n * 2).map((_, k) => k % 2 ? cable.points[0][1] : i), 2));
      return geometry;
    });
    const geometry = mergeGeometries(parts)!;
    parts.forEach((part) => part.dispose());
    // Transparente só para sumir na entrada no monitor (os fios passariam na frente da tela).
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, transparent: true });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = motion.time;
      shader.uniforms.uShift = shift;
      shader.uniforms.uIntro = intro;
      shader.uniforms.uWind = wind;
      shader.vertexShader = shader.vertexShader
        .replace("void main() {", `attribute vec2 aCable;\nuniform float uTime;\nuniform vec3 uShift[${count}];\nuniform float uIntro;\nuniform float uWind;\nvoid main() {`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          float i = aCable.x;
          float along = uv.x;
          transformed += uShift[int(i + 0.5)] * along * along;
          transformed.x += sin(along * 3.14159265) * sin(uTime * (0.55 + i * 0.013) + i * 2.399) * uWind;
          transformed.z += sin(along * 3.14159265) * cos(uTime * 0.43 + i) * uWind * 0.4;
          float grow = 1.0 - pow(1.0 - clamp((uIntro - i * 0.012) / ${motion.mobile ? "0.6" : "1.15"}, 0.0, 1.0), 3.0);
          transformed.y = mix(aCable.y, transformed.y, grow);`);
    };
    material.customProgramCacheKey = () => `mbf-cables-${count}`;
    const ends = CABLES.slice(0, count).map((cable) => {
      const item = OBJECTS.find((object) => object.id === cable.objectId)!;
      const end = new THREE.Vector3(...cable.points[cable.points.length - 1]);
      return { id: cable.objectId, end, local: end.clone().sub(new THREE.Vector3(...item.position)) };
    });
    return { geometry, material, shift, intro, wind, ends };
  }, [motion, count, palette]);
  useEffect(() => () => { cables.geometry.dispose(); cables.material.dispose(); }, [cables]);
  useFrame(() => {
    const fade = 1 - THREE.MathUtils.clamp((motion.exitProgress - 0.3) / 0.35, 0, 1);
    cables.material.opacity = fade;
    cables.material.visible = fade > 0;
    for (let i = 0; i < cables.ends.length; i++) {
      const piece = motion.pieces.get(cables.ends[i].id);
      if (piece) cables.shift.value[i].copy(cables.ends[i].local).applyMatrix4(piece.matrixWorld).sub(cables.ends[i].end);
    }
    cables.intro.value = motion.reduced ? 99 : motion.elapsed;
    cables.wind.value = motion.reduced ? 0 : 0.065;
  }, -1);
  return <mesh geometry={cables.geometry} material={cables.material} frustumCulled={false} raycast={() => null} />;
}

/** Entulho no chão: uma malha instanciada. */
function Rubble({ palette }: { palette: Palette }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const matrix = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion();
    RUBBLE.forEach((rock, i) => {
      quaternion.setFromEuler(new THREE.Euler(...rock.rotation));
      matrix.compose(new THREE.Vector3(...rock.position), quaternion, new THREE.Vector3(rock.size * 1.4, rock.size * 0.7, rock.size));
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, new THREE.Color(i % 3 ? palette.gray : palette.screen));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [palette]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, RUBBLE.length]} raycast={() => null}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial roughness={1} />
    </instancedMesh>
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
  const offset = useRef({ x: 0, y: 0, applied: -1 });
  const springs = useMemo(() => ({ x: { x: 0, v: 0 }, y: { x: 0, v: 0 } }), []);
  const entry = useMemo(() => ({ id: null as string | null, position: new THREE.Vector3(), aim: new THREE.Vector3() }), []);
  const motion = useContext(MotionContext);

  /** Posição a uma distância em que a tela do aparelho cobre o quadro inteiro. */
  function entryPose(id: string) {
    const piece = motion.pieces.get(id);
    const item = OBJECTS.find((object) => object.id === id);
    const inner = piece?.children[0]?.children[0];
    if (!piece || !item || !inner) return false;
    piece.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(piece);
    const dims = box.getSize(new THREE.Vector3());
    const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(inner.getWorldQuaternion(new THREE.Quaternion()));
    // Peças baixas (teclado, console) são vistas de cima.
    if (dims.y < dims.x * 0.45) normal.y += 1.1;
    normal.y = Math.max(normal.y, 0.05);
    normal.normalize();
    const center = box.getCenter(new THREE.Vector3());
    if (dims.y >= dims.x * 0.45) center.y = box.min.y + dims.y * (item.model === "rack" ? 0.62 : 0.56);
    // Fração da largura ocupada pela tela (vidro do CRT, painel plano, frente do rack).
    const screenW = item.size * (item.model === "panel" ? 0.85 : item.model === "rack" ? 0.3 : 0.6);
    const screenH = screenW * 0.72;
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const fill = Math.min(screenH / 2 / half, screenW / 2 / (half * camera.aspect)) * 0.76;
    const depth = Math.abs(normal.x) * dims.x / 2 + Math.abs(normal.y) * dims.y / 2 + Math.abs(normal.z) * dims.z / 2;
    entry.position.copy(center).addScaledVector(normal, Math.max(0.25, depth + fill));
    entry.aim.copy(center);
    entry.id = id;
    return true;
  }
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
    offset.current = { x: wide ? -size.width * 0.16 : size.width * 0.1, y: -size.height * 0.09, applied: 0 };
    camera.setViewOffset(size.width, size.height, offset.current.x, offset.current.y, size.width, size.height);
    camera.updateProjectionMatrix();
    scene.fog = new THREE.Fog(fog, distance * 1.12, distance * 2.8);
    entry.id = null;
    invalidate();
    return () => { scene.fog = null; };
  }, [camera, size.width, size.height, stack, scene, fog, invalidate, reducedMotion, motion, motion.mobile, entry]);
  useFrame((_, delta) => {
    const transit = motion.exitProgress > 0;
    if (reducedMotion || (motion.paused && !motion.exit && !transit)) return;
    const intro = Math.pow(1 - Math.min(1, motion.elapsed / (motion.mobile ? 0.85 : 1.6)), 3);
    // Mola levemente subamortecida: a câmera acompanha o cursor e assenta com um respiro.
    const x = spring(springs.x, motion.mobile ? motion.orbit.x : pointer.x * 0.42, delta, 38, 9);
    const y = spring(springs.y, motion.mobile ? motion.orbit.y : pointer.y * 0.2, delta, 38, 9);
    destination.current.copy(base.current);
    destination.current.x += x + Math.sin(motion.elapsed * 0.27) * 0.045;
    destination.current.y += y + Math.sin(motion.elapsed * 0.38) * 0.035 - intro * 2.2;
    aim.current.copy(look.current);
    aim.current.y -= intro * 1.3;
    const p = transit && motion.focus && (entry.id === motion.focus || entryPose(motion.focus)) ? easeInOutCubic(motion.exitProgress) : 0;
    if (p > 0) {
      // Distância interpolada em escala log: a tela cresce em ritmo constante em vez de saltar no fim.
      const from = destination.current.distanceTo(entry.aim);
      const to = entry.position.distanceTo(entry.aim);
      const k = from > to ? (from - from * Math.pow(to / from, p)) / (from - to) : p;
      destination.current.lerp(entry.position, k);
      aim.current.lerp(entry.aim, p);
    }
    camera.position.copy(destination.current);
    camera.lookAt(aim.current);
    // Inclinação lateral pequena, some quando a câmera entra na tela.
    camera.rotateZ(-x * 0.04 * (1 - p));
    // O enquadramento deslocado para a direita volta ao centro: a tela termina no meio do quadro.
    const keep = 1 - p;
    if (Math.abs(keep - offset.current.applied) > 1e-4) {
      offset.current.applied = keep;
      camera.setViewOffset(size.width, size.height, offset.current.x * keep, offset.current.y * keep, size.width, size.height);
    }
  });
  return null;
}

/** Luz branca que segue o grupo aceso e o cursor: brilho no lugar de contorno. */
function HoverLight({ active, color }: { active: SectionId | null; color: string }) {
  const motion = useContext(MotionContext);
  const light = useRef<THREE.PointLight>(null);
  const target = useMemo(() => new THREE.Vector3(), []);
  const glow = useMemo(() => ({ x: 0, v: 0 }), []);
  useFrame(({ pointer }, delta) => {
    if (!light.current) return;
    const on = active && !motion.reduced && !motion.mobile && !motion.exit;
    let count = 0;
    target.set(0, 0, 0);
    if (on) for (const item of OBJECTS) {
      if (item.section !== active) continue;
      const piece = motion.pieces.get(item.id);
      if (!piece) continue;
      target.add(piece.position);
      target.y += item.size * 0.5;
      count++;
    }
    if (count) {
      target.multiplyScalar(1 / count);
      target.x += pointer.x * 1.1;
      target.y += pointer.y * 0.7;
      target.z += 1.6;
      light.current.position.lerp(target, 1 - Math.exp(-8 * Math.min(delta, 0.05)));
    }
    light.current.intensity = Math.max(0, spring(glow, count ? 16 : 0, delta, 60, 13));
  });
  return <pointLight ref={light} color={color} intensity={0} distance={7} decay={2} />;
}

/**
 * Luz da sala. Na entrada num aparelho a sala escurece (fundo, névoa, chão e luzes
 * vão para a tinta) e só as telas, que não dependem de luz, continuam acesas.
 */
function Room({ palette }: { palette: Palette }) {
  const motion = useContext(MotionContext);
  const { scene } = useThree();
  const hemi = useRef<THREE.HemisphereLight>(null);
  const key = useRef<THREE.DirectionalLight>(null);
  const fill = useRef<THREE.DirectionalLight>(null);
  const floor = useRef<THREE.MeshBasicMaterial>(null);
  const colors = useMemo(() => ({ light: new THREE.Color(palette.background), dark: new THREE.Color(palette.ink), mix: new THREE.Color() }), [palette]);
  const applied = useRef(-1);
  useFrame(() => {
    const p = motion.reduced ? 0 : easeInOutCubic(motion.exitProgress);
    if (Math.abs(p - applied.current) < 1e-4) return;
    applied.current = p;
    const k = 1 - p * 0.82;
    if (hemi.current) hemi.current.intensity = 2.2 * k;
    if (key.current) key.current.intensity = 2.3 * k;
    if (fill.current) fill.current.intensity = 0.7 * k;
    colors.mix.copy(colors.light).lerp(colors.dark, p * 0.92);
    if (scene.background instanceof THREE.Color) scene.background.copy(colors.mix);
    if (scene.fog) scene.fog.color.copy(colors.mix);
    floor.current?.color.copy(colors.mix);
  });
  useEffect(() => { applied.current = -1; }, [palette]);
  return (
    <>
      <color attach="background" args={[palette.background]} />
      <hemisphereLight ref={hemi} args={[palette.screen, palette.gray, 2.2]} />
      <directionalLight ref={key} position={[-4, 8, 6]} intensity={2.3} />
      <directionalLight ref={fill} position={[6, 4, -3]} intensity={0.7} />
      <mesh rotation-x={-Math.PI / 2} raycast={() => null}>
        <planeGeometry args={[200, 200]} /><meshBasicMaterial ref={floor} color={palette.background} />
      </mesh>
    </>
  );
}

function Stage(props: SceneProps & { palette: Palette }) {
  const stack = useRef<THREE.Group>(null);
  const motion = useContext(MotionContext);
  const texture = useScreenTexture();
  useEffect(() => { props.onReady(); }, [props.onReady]);
  return (
    <>
      <Clock eventSource={props.eventSource} />
      <group ref={stack}>
        {(["panel", "rack"] as const).map((kind) => <Hardware key={kind} kind={kind} texture={texture}
          active={props.active} disabled={props.disabled} onHover={props.onHover} onSelect={props.onSelect} />)}
        {MODELS.map((model) => <Model key={model} model={model} texture={texture}
          active={props.active} disabled={props.disabled} onHover={props.onHover} onSelect={props.onSelect} />)}
      </group>
      <HoverLight active={props.active} color={props.palette.screen} />
      <Cables palette={props.palette} />
      <Rubble palette={props.palette} />
      {props.reducedMotion ? null : <Particles motion={motion} mobile={props.mobile} palette={props.palette} />}
      {/* Sombra de contato: renderiza só enquanto a pilha cai e assenta, depois congela (era um segundo passe da cena a cada quadro). */}
      <ContactShadows position={[0, 0.004, 0]} scale={16} resolution={props.mobile ? 256 : 512} blur={2.5} far={4.5}
        opacity={0.38} color={props.palette.ink} frames={props.reducedMotion || props.returnFrom ? 2 : SHADOW_FRAMES} />
      <Rig stack={stack} reducedMotion={props.reducedMotion} fog={props.palette.background} />
    </>
  );
}

export default function Scene(props: SceneProps) {
  const palette = usePalette();
  const [motion] = useState(() => createMotion(props.reducedMotion ? null : props.returnFrom));
  // DPR limitado a 1.5 (telas retina e celulares de DPR 3 renderizavam 3–4× mais pixels); cai para 1 se o fps cair.
  const [maxDpr] = useState(() => Math.min(typeof window === "undefined" ? 1 : window.devicePixelRatio || 1, 1.5));
  const [dpr, setDpr] = useState(maxDpr);
  motion.reduced = props.reducedMotion;
  motion.paused = props.paused;
  motion.mobile = props.mobile;
  motion.exit = props.exiting;
  return (
    <Canvas className="hub-canvas" style={{ position: "absolute", inset: 0 }} eventSource={props.eventSource as React.RefObject<HTMLElement>}
      eventPrefix="client" dpr={dpr} flat
      gl={{ antialias: maxDpr < 1.5, powerPreference: "high-performance", stencil: false }}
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
      <PerformanceMonitor flipflops={3} onDecline={() => setDpr(1)} onIncline={() => setDpr(maxDpr)} onFallback={() => setDpr(1)} />
      <MotionContext.Provider value={motion}>
        <Room palette={palette} />
        <Suspense fallback={null}><Stage {...props} palette={palette} /></Suspense>
      </MotionContext.Provider>
    </Canvas>
  );
}
