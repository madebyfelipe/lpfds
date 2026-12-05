"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { ContactShadows, Environment, Html, Lightformer, Outlines, Preload, useGLTF } from "@react-three/drei";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { DeskPhysicsWorld } from "@/lib/y2k-physics";
import { y2kSound } from "@/lib/y2k-sound";
import { CrtOs } from "./CrtOs";
import {
  CdDeck,
  emitSparkleBurst,
  FloatingY2KAtmosphere,
  GameBoyColor,
  LavaLamp,
  NokiaPhone,
  PostItNotes,
  THROWABLE_CONFIGS,
  ThrowableDeskProps,
  Y2KDesk,
  Y2KStudioBackdrop
} from "./DeskProps";
import {
  CAMERA_PRESETS,
  LAVA_PALETTES,
  type CameraSpotId,
  type OsWindowId,
  type PortfolioPreview
} from "./y2k-data";

// Pré-carregamento dos modelos CC0
const CC0_MODELS = [
  "/models/gato-crt.glb",
  "/models/gato-tower.glb",
  "/models/gato-keyboard.glb",
  "/models/console.glb"
] as const;

for (const m of CC0_MODELS) useGLTF.preload(m, false, true);

export type SceneProps = {
  spot: CameraSpotId;
  activeSection: OsWindowId | null;
  openWindows: OsWindowId[];
  focusedWindow: OsWindowId;
  projects: PortfolioPreview[];
  cdPlaying: boolean;
  cdTurbo: boolean;
  lavaPalette: number;
  rubyMode: boolean;
  soundOn: boolean;
  reducedMotion: boolean;
  osModalOpen: boolean;
  resetSignal: number;
  onSelectSpot: (spot: CameraSpotId) => void;
  onOpenWindow: (win: OsWindowId, flyTo?: CameraSpotId) => void;
  onCloseWindow: (win: OsWindowId) => void;
  onFocusWindow: (win: OsWindowId) => void;
  onToggleCd: (clientX?: number, clientY?: number) => void;
  onToggleSound: () => void;
  onCycleLava: (clientX?: number, clientY?: number) => void;
  onHoverHint: (hint: string | null, section?: OsWindowId | null) => void;
  onToast: (msg: string) => void;
  onReplayBoot: () => void;
  onExpandOs: () => void;
  onReady: () => void;
  onFail: () => void;
};

type MeshEntry = {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  matrix: THREE.Matrix4;
};

/** Neutraliza o tom bege dos modelos CC0 para prata gelo / branco pérola Y2K com alto brilho. */
function applyChromeFrostShader(mat: THREE.MeshPhysicalMaterial, desat: number, brightness: number) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uDesat = { value: desat };
    shader.uniforms.uBright = { value: brightness };
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "uniform float uDesat;\nuniform float uBright;\nvoid main() {")
      .replace(
        "#include <map_fragment>",
        [
          "#include <map_fragment>",
          "float luma = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));",
          "diffuseColor.rgb = mix(diffuseColor.rgb, vec3(luma), uDesat) * uBright;"
        ].join("\n")
      );
  };
  mat.customProgramCacheKey = () => `mbf-y2k-frost-${desat}-${brightness}`;
}

function useNormalizedGlb(
  modelPath: string,
  size: number,
  options: {
    tint: string;
    roughness?: number;
    metalness?: number;
    clearcoat?: number;
    desaturate?: number;
    brightness?: number;
  }
) {
  const { scene } = useGLTF(modelPath, false, true);
  const {
    tint,
    roughness = 0.24,
    metalness = 0.22,
    clearcoat = 0.9,
    desaturate = 0.85,
    brightness = 1.15
  } = options;

  return useMemo(() => {
    scene.updateMatrixWorld(true);
    const meshes: MeshEntry[] = [];
    const tintColor = new THREE.Color(tint);

    scene.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh) return;
      const orig = mesh.material as THREE.MeshStandardMaterial;
      const mat = new THREE.MeshPhysicalMaterial({
        map: orig.map ?? null,
        color: tintColor,
        roughness,
        metalness,
        clearcoat,
        clearcoatRoughness: 0.1
      });
      if (desaturate > 0) {
        applyChromeFrostShader(mat, desaturate, brightness);
      }
      if (mat.map) {
        mat.map.magFilter = THREE.LinearFilter;
        mat.map.minFilter = THREE.LinearMipmapLinearFilter;
        mat.map.anisotropy = 8;
        mat.map.needsUpdate = true;
      }
      meshes.push({
        geometry: mesh.geometry,
        material: mat,
        matrix: mesh.matrixWorld.clone()
      });
    });

    const box = new THREE.Box3().setFromObject(scene);
    const dims = box.getSize(new THREE.Vector3());
    const scale = size / Math.max(dims.x, dims.y, dims.z);
    const center = box.getCenter(new THREE.Vector3());
    const offset = new THREE.Vector3(-center.x * scale, -box.min.y * scale, -center.z * scale);

    return {
      meshes,
      scale,
      offset,
      worldDims: dims.clone().multiplyScalar(scale)
    };
  }, [scene, size, tint, roughness, metalness, clearcoat, desaturate, brightness]);
}

/* ============================================================================
   MONITOR CRT HERO (gato-crt.glb CC0) + MOLDURA CROMADA + MINI-OS REAL
   ============================================================================ */

function HeroCrtStation({
  position,
  lit,
  rubyMode,
  soundOn,
  reducedMotion,
  osModalOpen,
  openWindows,
  focusedWindow,
  projects,
  cdPlaying,
  cdTurbo,
  onHover,
  onSelectCrt,
  onOpenWindow,
  onCloseWindow,
  onFocusWindow,
  onToggleCd,
  onToggleSound,
  onToast,
  onReplayBoot,
  onExpandOs
}: {
  position: [number, number, number];
  lit: boolean;
  rubyMode: boolean;
  soundOn: boolean;
  reducedMotion: boolean;
  osModalOpen: boolean;
  openWindows: OsWindowId[];
  focusedWindow: OsWindowId;
  projects: PortfolioPreview[];
  cdPlaying: boolean;
  cdTurbo: boolean;
  onHover: (state: boolean) => void;
  onSelectCrt: () => void;
  onOpenWindow: (win: OsWindowId) => void;
  onCloseWindow: (win: OsWindowId) => void;
  onFocusWindow: (win: OsWindowId) => void;
  onToggleCd: () => void;
  onToggleSound: () => void;
  onToast: (msg: string) => void;
  onReplayBoot: () => void;
  onExpandOs: () => void;
}) {
  const crt = useNormalizedGlb("/models/gato-crt.glb", 2.04, {
    tint: rubyMode ? "#fff0f4" : "#e8f5ff",
    roughness: 0.2,
    metalness: 0.24,
    clearcoat: 0.95,
    desaturate: 0.92,
    brightness: 1.24
  });

  const degaussUntil = useRef(0);
  const [degaussing, setDegaussing] = useState(false);
  const wobbleRef = useRef<THREE.Group>(null);

  // Coordenadas exatas da abertura frontal do gato-crt.glb (inclinada em -0.095 rad)
  const screenAnchor = useMemo(() => {
    const scale = crt.scale;
    // Em coordenadas locais do gato-crt.glb:
    // abertura X: ±0.202, Y: 0.193..0.488 (centro 0.3405), Z frontal: 0.1845, offsetZ = +0.04634 * scale
    const centerY = 0.343 * scale + crt.offset.y;
    const frontZ = 0.189 * scale + crt.offset.z;
    const width = 0.408 * scale;
    const height = 0.292 * scale;
    return {
      x: 0,
      y: centerY,
      z: frontZ,
      w: width,
      h: height,
      tiltX: -0.095
    };
  }, [crt]);

  useFrame(({ clock }) => {
    if (!wobbleRef.current) return;
    const now = performance.now();
    if (degaussing && now > degaussUntil.current) {
      setDegaussing(false);
    }
    if (degaussing && !reducedMotion) {
      const rem = (degaussUntil.current - now) / 750;
      const shake = Math.sin(clock.elapsedTime * 70) * 0.014 * rem;
      wobbleRef.current.rotation.z = shake;
      wobbleRef.current.position.x = shake * 0.6;
    } else {
      wobbleRef.current.rotation.z = 0;
      wobbleRef.current.position.x = 0;
    }
  });

  const triggerDegauss = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    degaussUntil.current = performance.now() + 750;
    setDegaussing(true);
    y2kSound.playDegauss();
    emitSparkleBurst(e.clientX, e.clientY, rubyMode);
    onToast("Degauss CRT ativado");
  };

  const outlineColor = rubyMode ? "#e0142c" : "#0088ff";
  const accentTrim = rubyMode ? "#ff4c6e" : "#22b8ff";

  return (
    <group position={position}>
      <group ref={wobbleRef}>
        {/* Malha geométrica limpa do monitor CRT CC0 (gato-crt.glb) */}
        <group
          position={crt.offset}
          scale={crt.scale}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHover(true);
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            onHover(false);
          }}
          onClick={(e) => {
            e.stopPropagation();
            onSelectCrt();
          }}
        >
          {crt.meshes.map((m, i) => (
            <mesh key={i} geometry={m.geometry} material={m.material} matrixAutoUpdate={false} matrix={m.matrix}>
              <Outlines visible={lit} color={outlineColor} thickness={2.4} />
            </mesh>
          ))}
        </group>

        {/* Detalhe translúcido iMac-aqua na parte superior traseira do CRT */}
        <mesh position={[0, 1.56, -0.34]} rotation={[-0.14, 0, 0]}>
          <boxGeometry args={[1.52, 0.42, 0.96]} />
          <meshPhysicalMaterial
            color={rubyMode ? "#ff4d72" : "#18a8ff"}
            roughness={0.12}
            metalness={0.1}
            clearcoat={1}
            transparent
            opacity={0.44}
          />
        </mesh>

        {/* Moldura de precisão cromada e vidro escuro que emoldura 100% o MBF-OS */}
        <group position={[screenAnchor.x, screenAnchor.y, screenAnchor.z]} rotation={[screenAnchor.tiltX, 0, 0]}>
          {/* Fundo escuro de tubo CRT */}
          <mesh position={[0, 0, -0.018]}>
            <planeGeometry args={[screenAnchor.w + 0.06, screenAnchor.h + 0.06]} />
            <meshStandardMaterial
              color={rubyMode ? "#260712" : "#061d3e"}
              emissive={degaussing ? "#68f0ff" : rubyMode ? "#750c24" : "#0a54b5"}
              emissiveIntensity={degaussing ? 1.4 : 0.48}
              roughness={0.1}
              metalness={0.4}
            />
          </mesh>

          {/* Frisos cromados espelhados nas 4 bordas da tela */}
          <mesh position={[0, screenAnchor.h * 0.5 + 0.025, 0.004]}>
            <boxGeometry args={[screenAnchor.w + 0.095, 0.036, 0.036]} />
            <meshStandardMaterial color="#f0f7ff" metalness={0.96} roughness={0.08} />
          </mesh>
          <mesh position={[0, -screenAnchor.h * 0.5 - 0.025, 0.004]}>
            <boxGeometry args={[screenAnchor.w + 0.095, 0.036, 0.036]} />
            <meshStandardMaterial color="#f0f7ff" metalness={0.96} roughness={0.08} />
          </mesh>
          <mesh position={[-screenAnchor.w * 0.5 - 0.028, 0, 0.004]}>
            <boxGeometry args={[0.038, screenAnchor.h + 0.075, 0.036]} />
            <meshStandardMaterial color="#e6f1fc" metalness={0.96} roughness={0.08} />
          </mesh>
          <mesh position={[screenAnchor.w * 0.5 + 0.028, 0, 0.004]}>
            <boxGeometry args={[0.038, screenAnchor.h + 0.075, 0.036]} />
            <meshStandardMaterial color="#e6f1fc" metalness={0.96} roughness={0.08} />
          </mesh>

          {/* Filete translúcido aqua no queixo da moldura */}
          <mesh position={[0, -screenAnchor.h * 0.5 - 0.145, 0.045]}>
            <boxGeometry args={[0.4, 0.024, 0.018]} />
            <meshStandardMaterial color="#f2f8ff" metalness={0.95} roughness={0.1} />
          </mesh>
          <mesh position={[0, -screenAnchor.h * 0.5 - 0.145, 0.056]}>
            <boxGeometry args={[0.3, 0.01, 0.008]} />
            <meshBasicMaterial color={accentTrim} />
          </mesh>

          {/* LED Power luminoso embutido no botão do monitor (clique aciona Degauss) */}
          <mesh
            position={[0.485, -screenAnchor.h * 0.5 - 0.19, 0.145]}
            onClick={triggerDegauss}
            onPointerOver={(e) => {
              e.stopPropagation();
              onHover(true);
            }}
          >
            <sphereGeometry args={[0.022, 14, 14]} />
            <meshBasicMaterial color={degaussing ? "#ffffff" : rubyMode ? "#ff385c" : "#1cf2b4"} />
          </mesh>
          <mesh position={[0.485, -screenAnchor.h * 0.5 - 0.19, 0.145]} onClick={triggerDegauss}>
            <sphereGeometry args={[0.085, 10, 10]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>

          {/* Mini-OS DOM interativo real embutido no ecrã via drei <Html transform> */}
          {!osModalOpen ? (
            <Html
              transform
              position={[0, 0, 0.014]}
              distanceFactor={0.98}
              zIndexRange={[15, 1]}
              style={{
                width: "580px",
                height: "412px",
                pointerEvents: "auto"
              }}
            >
              <CrtOs
                mode="crt"
                openWindows={openWindows}
                focusedWindow={focusedWindow}
                projects={projects}
                cdPlaying={cdPlaying}
                cdTurbo={cdTurbo}
                rubyMode={rubyMode}
                soundOn={soundOn}
                degaussing={degaussing}
                onOpenWindow={onOpenWindow}
                onCloseWindow={onCloseWindow}
                onFocusWindow={onFocusWindow}
                onToggleCd={onToggleCd}
                onToggleSound={onToggleSound}
                onReplayBoot={onReplayBoot}
                onExpandModal={onExpandOs}
                onRequestFocusCrt={onSelectCrt}
              />
            </Html>
          ) : null}
        </group>

        {/* Luz emitida pela tela sobre o teclado e a mesa */}
        <pointLight
          position={[0, 1.15, 1.32]}
          color={rubyMode ? "#ff5278" : "#4ccdff"}
          intensity={reducedMotion ? 1.1 : 1.6}
          distance={4.2}
        />

        {/* Post-its clicáveis alinhados ao monitor */}
        <PostItNotes screenY={screenAnchor.y} screenZ={screenAnchor.z} onClickHint={onToast} />
      </group>
    </group>
  );
}

/* ============================================================================
   PERIFÉRICOS CC0 NA MESA (TORRE, TECLADO, CONSOLE)
   ============================================================================ */

function DeskGlbProp({
  model,
  size,
  position,
  rotationY,
  tint,
  lit,
  outlineColor,
  reducedMotion,
  hoverLift = 0.055,
  hoverSpin = false,
  onHover,
  onClick,
  children
}: {
  model: string;
  size: number;
  position: [number, number, number];
  rotationY: number;
  tint: string;
  lit: boolean;
  outlineColor: string;
  reducedMotion: boolean;
  hoverLift?: number;
  hoverSpin?: boolean;
  onHover: (state: boolean) => void;
  onClick: (e: ThreeEvent<MouseEvent>) => void;
  children?: React.ReactNode;
}) {
  const glb = useNormalizedGlb(model, size, {
    tint,
    roughness: 0.24,
    metalness: 0.22,
    clearcoat: 0.88,
    desaturate: 0.84,
    brightness: 1.18
  });
  const animRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (!animRef.current) return;
    const ty = lit && !reducedMotion ? hoverLift : 0;
    animRef.current.position.y = THREE.MathUtils.damp(animRef.current.position.y, ty, 9, delta);
    const tryRot = lit && hoverSpin && !reducedMotion ? 0.16 : 0;
    animRef.current.rotation.y = THREE.MathUtils.damp(animRef.current.rotation.y, tryRot, 7, delta);
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <group ref={animRef}>
        <group
          position={glb.offset}
          scale={glb.scale}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHover(true);
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            onHover(false);
          }}
          onClick={(e) => {
            e.stopPropagation();
            onClick(e);
          }}
        >
          {glb.meshes.map((m, i) => (
            <mesh key={i} geometry={m.geometry} material={m.material} matrixAutoUpdate={false} matrix={m.matrix}>
              <Outlines visible={lit} color={outlineColor} thickness={2.4} />
            </mesh>
          ))}
        </group>
        {children}
      </group>
    </group>
  );
}

/* ============================================================================
   RIG DE CÂMERA COM VOO SUAVE ENTRE HOTSPOTS + PARALLAX DE MOUSE
   ============================================================================ */

function CameraRig({
  spot,
  reducedMotion,
  dragLocked
}: {
  spot: CameraSpotId;
  reducedMotion: boolean;
  dragLocked: boolean;
}) {
  const camera = useThree((s) => s.camera as THREE.PerspectiveCamera);
  const size = useThree((s) => s.size);
  const pointer = useThree((s) => s.pointer);
  const targetRef = useRef(new THREE.Vector3(...CAMERA_PRESETS.mesa.desktopTarget));
  const desiredPos = useRef(new THREE.Vector3());
  const desiredTarget = useRef(new THREE.Vector3());
  const initialized = useRef(false);

  const isMobile = size.width <= 860;

  useEffect(() => {
    const preset = CAMERA_PRESETS[spot];
    const p = isMobile ? preset.mobilePos : preset.desktopPos;
    const t = isMobile ? preset.mobileTarget : preset.desktopTarget;
    camera.fov = isMobile ? 44 : 33;
    camera.updateProjectionMatrix();

    if (!initialized.current || reducedMotion) {
      camera.position.set(p[0], p[1], p[2]);
      targetRef.current.set(t[0], t[1], t[2]);
      camera.lookAt(targetRef.current);
      initialized.current = true;
    }
  }, [spot, isMobile, reducedMotion, camera]);

  useFrame((_, delta) => {
    const preset = CAMERA_PRESETS[spot];
    const p = isMobile ? preset.mobilePos : preset.desktopPos;
    const t = isMobile ? preset.mobileTarget : preset.desktopTarget;

    if (reducedMotion) {
      camera.position.set(p[0], p[1], p[2]);
      targetRef.current.set(t[0], t[1], t[2]);
      camera.lookAt(targetRef.current);
      return;
    }

    const pxAmp = dragLocked ? 0.04 : spot === "crt" ? 0.05 : 0.36;
    const pyAmp = dragLocked ? 0.02 : spot === "crt" ? 0.03 : 0.16;

    desiredPos.current.set(p[0] + pointer.x * pxAmp, p[1] + pointer.y * pyAmp, p[2]);
    desiredTarget.current.set(t[0], t[1], t[2]);

    const smooth = spot === "crt" ? 6.5 : 4.8;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredPos.current.x, smooth, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredPos.current.y, smooth, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredPos.current.z, smooth, delta);

    targetRef.current.x = THREE.MathUtils.damp(targetRef.current.x, desiredTarget.current.x, smooth, delta);
    targetRef.current.y = THREE.MathUtils.damp(targetRef.current.y, desiredTarget.current.y, smooth, delta);
    targetRef.current.z = THREE.MathUtils.damp(targetRef.current.z, desiredTarget.current.z, smooth, delta);

    camera.lookAt(targetRef.current);
  });

  return null;
}

function ReadySignal({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    onReady();
  }, [onReady]);
  return null;
}

/* ============================================================================
   CONTEÚDO INTERNO DA CENA 3D (ESTÚDIO CROMADO, FÍSICA, ARRASTO E OBJETOS)
   ============================================================================ */

function Y2KRoomContent(props: SceneProps) {
  const {
    spot,
    activeSection,
    openWindows,
    focusedWindow,
    projects,
    cdPlaying,
    cdTurbo,
    lavaPalette,
    rubyMode,
    soundOn,
    reducedMotion,
    osModalOpen,
    resetSignal,
    onSelectSpot,
    onOpenWindow,
    onCloseWindow,
    onFocusWindow,
    onToggleCd,
    onToggleSound,
    onCycleLava,
    onHoverHint,
    onToast,
    onReplayBoot,
    onExpandOs,
    onReady
  } = props;

  const [hoveredObj, setHoveredObj] = useState<string | null>(null);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const dragStartScreen = useRef<{ x: number; y: number } | null>(null);
  const draggedMoved = useRef(false);

  const physicsWorld = useMemo(
    () =>
      new DeskPhysicsWorld(
        THROWABLE_CONFIGS,
        {
          minX: -2.95,
          maxX: 2.95,
          minZ: -1.25,
          maxZ: 1.65,
          surfaceY: 0
        },
        (speed) => y2kSound.playClack(speed)
      ),
    []
  );

  useEffect(() => {
    if (resetSignal > 0) {
      physicsWorld.resetAll(reducedMotion);
    }
  }, [resetSignal, reducedMotion, physicsWorld]);

  useEffect(() => {
    if (reducedMotion) physicsWorld.resetAll(true);
  }, [reducedMotion, physicsWorld]);

  const finishDrag = useCallback(() => {
    if (!activeDragId) return;
    const id = activeDragId;
    const cfg = THROWABLE_CONFIGS.find((c) => c.id === id);
    physicsWorld.endDrag(id);
    if (!draggedMoved.current && cfg) {
      physicsWorld.popBody(id, (Math.random() - 0.5) * 1.4, 3.4, (Math.random() - 0.5) * 1.4);
      y2kSound.playClick(1.1);
      if (cfg.windowId) {
        onOpenWindow(cfg.windowId, "crt");
      }
    }
    setActiveDragId(null);
    dragStartScreen.current = null;
    draggedMoved.current = false;
  }, [activeDragId, physicsWorld, onOpenWindow]);

  useEffect(() => {
    if (!activeDragId) return;
    const onUp = () => finishDrag();
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [activeDragId, finishDrag]);

  const handleStartDrag = useCallback(
    (id: string, e: ThreeEvent<PointerEvent>) => {
      setActiveDragId(id);
      dragStartScreen.current = { x: e.clientX, y: e.clientY };
      draggedMoved.current = false;
      physicsWorld.startDrag(id, e.point.x, 0.36, e.point.z);
      y2kSound.playClick(1.25);
    },
    [physicsWorld]
  );

  const handleDragPlaneMove = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (!activeDragId) return;
      e.stopPropagation();
      if (dragStartScreen.current) {
        const d = Math.hypot(e.clientX - dragStartScreen.current.x, e.clientY - dragStartScreen.current.y);
        if (d > 7) draggedMoved.current = true;
      }
      physicsWorld.moveDrag(activeDragId, e.point.x, 0.38, e.point.z);
    },
    [activeDragId, physicsWorld]
  );

  const outlineColor = rubyMode ? "#e0142c" : "#0080ff";
  const fogColor = rubyMode ? "#fae0e8" : "#d0ecff";

  return (
    <>
      <fog attach="fog" args={[fogColor, 14, 34]} />

      {/* Ambiente de estúdio cromado líquido: prata brilhante + faixas cobalto para reflexo Y2K nítido */}
      <Environment resolution={256}>
        <color attach="background" args={[rubyMode ? "#8a1834" : "#286cc8"]} />
        {/* Softbox principal branca no topo */}
        <Lightformer
          form="rect"
          intensity={4.2}
          position={[0, 7, 2.5]}
          rotation={[Math.PI / 2.1, 0, 0]}
          scale={[18, 7, 1]}
          color="#ffffff"
        />
        {/* Amplo rebatedor frontal prata-branco para as faces das estrelas cromadas brilharem */}
        <Lightformer
          form="rect"
          intensity={2.8}
          position={[0, 2.4, 9]}
          rotation={[0, Math.PI, 0]}
          scale={[22, 10, 1]}
          color="#f4faff"
        />
        {/* Faixa de horizonte azul-gelo */}
        <Lightformer
          form="rect"
          intensity={2.4}
          position={[0, -0.8, 7]}
          rotation={[0, Math.PI, 0]}
          scale={[20, 2.2, 1]}
          color={rubyMode ? "#ffb8c8" : "#80d8ff"}
        />
        {/* Anel lateral ciano vibrante */}
        <Lightformer
          form="ring"
          intensity={3.6}
          position={[-6, 2.8, 2]}
          rotation={[0, Math.PI / 2, 0]}
          scale={5.5}
          color={rubyMode ? "#ff4e78" : "#3ce2ff"}
        />
        {/* Rebatedor direito prata/azul */}
        <Lightformer
          form="rect"
          intensity={3.2}
          position={[6.5, 2.6, 1.2]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[10, 5.5, 1]}
          color={rubyMode ? "#ffd0dc" : "#b8e4ff"}
        />
        {/* Luz de recorte traseira */}
        <Lightformer
          form="circle"
          intensity={3.2}
          position={[0, 2.4, -7]}
          scale={7}
          color="#ffffff"
        />
        {/* Rebatedor inferior suave */}
        <Lightformer
          form="rect"
          intensity={1.8}
          position={[0, -6, 1]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[16, 16, 1]}
          color={rubyMode ? "#d87a92" : "#78bef5"}
        />
      </Environment>

      {/* Iluminação direcional equilibrada com volume real e contraste Y2K */}
      <hemisphereLight args={[0xffffff, rubyMode ? 0xd06884 : 0x3b8ce0, 0.92]} />
      <directionalLight position={[4.8, 7.2, 5.2]} intensity={1.75} color="#ffffff" />
      <directionalLight position={[-5.4, 3.6, 2.2]} intensity={1.05} color={rubyMode ? "#ff688c" : "#34c8ff"} />
      <directionalLight position={[0.4, 4.0, -5.5]} intensity={0.85} color="#e6f5ff" />

      {/* Sky dome Y2K + grade radial + anel orbital cromado */}
      <Y2KStudioBackdrop rubyMode={rubyMode} turbo={cdTurbo} reducedMotion={reducedMotion} />

      {/* Mesa translúcida Y2K + cabos arqueados + mousepad gel */}
      <Y2KDesk rubyMode={rubyMode} />

      {/* Plano invisível de captura de arrasto durante física ativa */}
      {activeDragId ? (
        <mesh
          position={[0, 0.36, 0.2]}
          rotation={[-Math.PI / 2, 0, 0]}
          onPointerMove={handleDragPlaneMove}
          onPointerUp={(e) => {
            e.stopPropagation();
            finishDrag();
          }}
        >
          <planeGeometry args={[28, 28]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      ) : null}

      {/* 1. CENTRO: Monitor CRT Hero (gato-crt.glb CC0) + Mini-OS Real */}
      <HeroCrtStation
        position={[-0.04, 0, -0.34]}
        lit={activeSection === "portfolio" || hoveredObj === "crt"}
        rubyMode={rubyMode}
        soundOn={soundOn}
        reducedMotion={reducedMotion}
        osModalOpen={osModalOpen}
        openWindows={openWindows}
        focusedWindow={focusedWindow}
        projects={projects}
        cdPlaying={cdPlaying}
        cdTurbo={cdTurbo}
        onHover={(s) => {
          setHoveredObj(s ? "crt" : null);
          onHoverHint(s ? "Monitor CRT · MBF-OS 2002 (clique para focar)" : null, s ? "portfolio" : null);
          if (s) y2kSound.playHover();
        }}
        onSelectCrt={() => {
          y2kSound.playClick(1.05);
          onSelectSpot("crt");
        }}
        onOpenWindow={(w) => onOpenWindow(w)}
        onCloseWindow={onCloseWindow}
        onFocusWindow={onFocusWindow}
        onToggleCd={() => onToggleCd()}
        onToggleSound={onToggleSound}
        onToast={onToast}
        onReplayBoot={onReplayBoot}
        onExpandOs={onExpandOs}
      />

      {/* 2. FRENTE-CENTRO: Teclado CC0 (gato-keyboard.glb) -> Portfólio */}
      <DeskGlbProp
        model="/models/gato-keyboard.glb"
        size={1.48}
        position={[-0.06, 0, 1.08]}
        rotationY={0.02}
        tint={rubyMode ? "#ffe8ee" : "#eaf6ff"}
        lit={activeSection === "portfolio" || hoveredObj === "keyboard"}
        outlineColor={outlineColor}
        reducedMotion={reducedMotion}
        hoverLift={0.038}
        onHover={(s) => {
          setHoveredObj(s ? "keyboard" : null);
          onHoverHint(s ? "Teclado · abre Portfólio no CRT" : null, s ? "portfolio" : null);
          if (s) y2kSound.playHover();
        }}
        onClick={() => {
          y2kSound.playClick(1.1);
          onOpenWindow("portfolio", "crt");
        }}
      />

      {/* 3. DIREITA-FUNDO: Torre PC CC0 (gato-tower.glb) -> Sobre */}
      <DeskGlbProp
        model="/models/gato-tower.glb"
        size={1.42}
        position={[1.88, 0, -0.52]}
        rotationY={-0.34}
        tint={rubyMode ? "#ffd4e0" : "#a8dcff"}
        lit={activeSection === "sobre" || hoveredObj === "tower"}
        outlineColor={outlineColor}
        reducedMotion={reducedMotion}
        hoverLift={0.06}
        onHover={(s) => {
          setHoveredObj(s ? "tower" : null);
          onHoverHint(s ? "Torre Ice Blue · abre Sobre o Estúdio" : null, s ? "sobre" : null);
          if (s) y2kSound.playHover();
        }}
        onClick={() => {
          y2kSound.playWindowOpen();
          onOpenWindow("sobre", "crt");
        }}
      >
        {/* LEDs luminosos frontais da torre */}
        <mesh position={[-0.14, 0.36, 0.7]}>
          <sphereGeometry args={[0.026, 12, 12]} />
          <meshBasicMaterial color={rubyMode ? "#ff2442" : "#00f0ff"} />
        </mesh>
        <mesh position={[-0.14, 0.29, 0.7]}>
          <sphereGeometry args={[0.019, 12, 12]} />
          <meshBasicMaterial color="#68ffac" />
        </mesh>
      </DeskGlbProp>

      {/* 4. DIREITA-FRENTE: Console CC0 (console.glb) -> Serviços */}
      <DeskGlbProp
        model="/models/console.glb"
        size={0.82}
        position={[1.44, 0, 0.46]}
        rotationY={-0.44}
        tint={rubyMode ? "#ffe4ec" : "#e5f3ff"}
        lit={activeSection === "servicos" || hoveredObj === "console"}
        outlineColor={outlineColor}
        reducedMotion={reducedMotion}
        hoverLift={0.065}
        hoverSpin
        onHover={(s) => {
          setHoveredObj(s ? "console" : null);
          onHoverHint(s ? "Console 2002 · abre Serviços" : null, s ? "servicos" : null);
          if (s) y2kSound.playHover();
        }}
        onClick={() => {
          y2kSound.playWindowOpen();
          onOpenWindow("servicos", "crt");
        }}
      />

      {/* 5. DIREITA-EXTREMA: Game Boy Color translúcido procedural -> Serviços */}
      <GameBoyColor
        position={[2.22, 0, 0.76]}
        rotationY={-0.62}
        rubyMode={rubyMode}
        reducedMotion={reducedMotion}
        hovered={activeSection === "servicos" || hoveredObj === "gbc"}
        onHover={(s) => {
          setHoveredObj(s ? "gbc" : null);
          onHoverHint(s ? "Game Boy Translúcido · abre Serviços" : null, s ? "servicos" : null);
          if (s) y2kSound.playHover();
        }}
        onClick={(e) => {
          emitSparkleBurst(e.clientX, e.clientY, rubyMode);
          y2kSound.playWindowOpen();
          onOpenWindow("servicos", "crt");
        }}
      />

      {/* 6. ESQUERDA-FUNDO: Lava Lamp cromada translúcida procedural */}
      <LavaLamp
        position={[-2.06, 0, -0.58]}
        paletteIndex={lavaPalette}
        reducedMotion={reducedMotion}
        hovered={hoveredObj === "lava"}
        onHover={(s) => {
          setHoveredObj(s ? "lava" : null);
          onHoverHint(
            s ? `Lava Lamp · ${LAVA_PALETTES[lavaPalette % LAVA_PALETTES.length].name} (clique para trocar cor)` : null
          );
          if (s) y2kSound.playHover();
        }}
        onClick={(e) => {
          emitSparkleBurst(e.clientX, e.clientY, rubyMode);
          onCycleLava(e.clientX, e.clientY);
        }}
      />

      {/* 7. ESQUERDA-FRENTE: CD Holográfico giratório + Deck Discman (5x cliques = Turbo) */}
      <CdDeck
        position={[-1.86, 0, 0.62]}
        playing={cdPlaying}
        turbo={cdTurbo}
        rubyMode={rubyMode}
        reducedMotion={reducedMotion}
        hovered={hoveredObj === "cd"}
        onHover={(s) => {
          setHoveredObj(s ? "cd" : null);
          onHoverHint(
            s
              ? cdTurbo
                ? "CD Mix 2002 · Modo Turbo ativo"
                : "CD Mix 2002 · tocar/pausar (segredo em 5 cliques)"
              : null
          );
          if (s) y2kSound.playHover();
        }}
        onClick={(e) => {
          emitSparkleBurst(e.clientX, e.clientY, rubyMode);
          onToggleCd(e.clientX, e.clientY);
        }}
      />

      {/* 8. FRENTE-ESQUERDA: Celular Nokia 2002 -> Contato */}
      <NokiaPhone
        position={[-1.18, 0, 1.14]}
        rotationY={0.34}
        rubyMode={rubyMode}
        reducedMotion={reducedMotion}
        hovered={activeSection === "contato" || hoveredObj === "nokia"}
        onHover={(s) => {
          setHoveredObj(s ? "nokia" : null);
          onHoverHint(s ? "Celular 2002 · abre Contato" : null, s ? "contato" : null);
          if (s) y2kSound.playHover();
        }}
        onClick={(e) => {
          emitSparkleBurst(e.clientX, e.clientY, rubyMode);
          onOpenWindow("contato", "crt");
        }}
      />

      {/* 9. OBJETOS ARRASTÁVEIS E LANÇÁVEIS COM FÍSICA LEVE (Disquetes, Mouse Gel G3, Estrela) */}
      <ThrowableDeskProps
        world={physicsWorld}
        rubyMode={rubyMode}
        reducedMotion={reducedMotion}
        activeDragId={activeDragId}
        onStartDrag={handleStartDrag}
        onHoverLabel={(lbl) => onHoverHint(lbl)}
        onClickWindow={(w) => onOpenWindow(w, "crt")}
      />

      {/* 10. BOLHAS ESTOURÁVEIS + ESTRELAS CROMADAS CLICÁVEIS */}
      <FloatingY2KAtmosphere
        rubyMode={rubyMode}
        turbo={cdTurbo}
        reducedMotion={reducedMotion}
        onBubblePop={(e) => {
          y2kSound.playBubblePop();
          emitSparkleBurst(e.clientX, e.clientY, rubyMode);
        }}
        onStarSpin={(e) => {
          y2kSound.playStarChime();
          emitSparkleBurst(e.clientX, e.clientY, rubyMode);
        }}
      />

      {/* Sombras suaves ancorando todos os objetos no tampo de vidro */}
      <ContactShadows
        position={[0, 0.004, 0.15]}
        scale={9.4}
        resolution={512}
        blur={2.0}
        far={2.6}
        opacity={0.44}
        color={rubyMode ? "#6c0a22" : "#0b468c"}
        frames={1}
      />

      <CameraRig spot={spot} reducedMotion={reducedMotion} dragLocked={activeDragId !== null} />
      <Preload all />
      <ReadySignal onReady={onReady} />
    </>
  );
}

export default function Scene(props: SceneProps) {
  return (
    <Canvas
      className="hub-canvas"
      dpr={[1, 1.75]}
      gl={{
        antialias: true,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.02
      }}
      camera={{ fov: 33, near: 0.1, far: 90, position: [0.16, 2.28, 6.28] }}
      frameloop={props.reducedMotion ? "demand" : "always"}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", props.onFail, { once: true });
      }}
      aria-hidden="true"
    >
      <Suspense fallback={null}>
        <Y2KRoomContent {...props} />
      </Suspense>
    </Canvas>
  );
}
