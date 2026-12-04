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
  Y2KDesk
} from "./DeskProps";
import {
  CAMERA_PRESETS,
  LAVA_PALETTES,
  type CameraSpotId,
  type OsWindowId,
  type PortfolioPreview
} from "./y2k-data";

// Pré-carregamento dos modelos CC0 (meshopt habilitado no 3º parâmetro)
const CC0_MODELS = [
  "/models/crt.glb",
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
  reducedMotion: boolean;
  osModalOpen: boolean;
  resetSignal: number;
  onSelectSpot: (spot: CameraSpotId) => void;
  onOpenWindow: (win: OsWindowId, flyTo?: CameraSpotId) => void;
  onCloseWindow: (win: OsWindowId) => void;
  onFocusWindow: (win: OsWindowId) => void;
  onToggleCd: (clientX?: number, clientY?: number) => void;
  onCycleLava: (clientX?: number, clientY?: number) => void;
  onHoverHint: (hint: string | null, section?: OsWindowId | null) => void;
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

/**
 * Normaliza um GLB CC0 para apoiar em y = 0, centrado em X/Z, com a maior
 * dimensão igual a `size`. Aplica acabamento Y2K perolado/ice-blue sem perder
 * os detalhes da textura original.
 */
/** Neutraliza o tom bege-amarelado do CRT para prata gelo / branco pérola Y2K. */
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
    pixelFilter?: boolean;
    desaturate?: number;
    brightness?: number;
  }
) {
  const { scene } = useGLTF(modelPath, false, true);
  const {
    tint,
    roughness = 0.36,
    metalness = 0.16,
    clearcoat = 0.55,
    pixelFilter = false,
    desaturate = 0,
    brightness = 1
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
        clearcoatRoughness: 0.16
      });
      if (desaturate > 0) {
        applyChromeFrostShader(mat, desaturate, brightness);
      }
      if (mat.map) {
        if (pixelFilter) {
          mat.map.magFilter = THREE.NearestFilter;
          mat.map.minFilter = THREE.LinearMipmapLinearFilter;
        }
        mat.map.anisotropy = 4;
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
  }, [scene, size, tint, roughness, metalness, clearcoat, pixelFilter, desaturate, brightness]);
}

/* ============================================================================
   MONITOR CRT HERO (crt.glb CC0) + MINI-OS REAL VIA DREI <Html transform>
   ============================================================================ */

function HeroCrtStation({
  position,
  lit,
  rubyMode,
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
  onReplayBoot,
  onExpandOs
}: {
  position: [number, number, number];
  lit: boolean;
  rubyMode: boolean;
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
  onReplayBoot: () => void;
  onExpandOs: () => void;
}) {
  const crt = useNormalizedGlb("/models/crt.glb", 1.94, {
    tint: rubyMode ? "#fff0f4" : "#e2f2ff",
    roughness: 0.24,
    metalness: 0.22,
    clearcoat: 0.88,
    desaturate: 0.92,
    brightness: 1.18
  });

  // Mede nos vértices decodificados do crt.glb a face frontal real do vidro
  // da tela para encaixar o <Html transform> sem folga nem z-fighting.
  const screenAnchor = useMemo(() => {
    const v = new THREE.Vector3();
    let maxGlassZ = 0.72;
    const minY = crt.worldDims.y * 0.48;
    const maxY = crt.worldDims.y * 0.78;

    for (const entry of crt.meshes) {
      const posAttr = entry.geometry.attributes.position as THREE.BufferAttribute | undefined;
      if (!posAttr) continue;
      for (let i = 0; i < posAttr.count; i += 4) {
        v.fromBufferAttribute(posAttr, i).applyMatrix4(entry.matrix);
        v.multiplyScalar(crt.scale).add(crt.offset);
        if (Math.abs(v.x) < 0.24 && v.y > minY && v.y < maxY) {
          if (v.z > maxGlassZ) maxGlassZ = v.z;
        }
      }
    }
    return {
      x: 0,
      y: crt.worldDims.y * 0.642,
      z: maxGlassZ + 0.025
    };
  }, [crt]);

  const outlineColor = rubyMode ? "#e0142c" : "#0088ff";

  return (
    <group position={position}>
      {/* Malha do monitor CRT CC0 */}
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
            <Outlines visible={lit} color={outlineColor} thickness={2.5} />
          </mesh>
        ))}
      </group>

      {/* Moldura interna brilhante de vidro do CRT (enquadra o DOM OS) */}
      <mesh position={[screenAnchor.x, screenAnchor.y, screenAnchor.z - 0.014]} rotation={[-0.02, 0, 0]}>
        <planeGeometry args={[1.24, 0.94]} />
        <meshStandardMaterial
          color={rubyMode ? "#2a0914" : "#072244"}
          emissive={rubyMode ? "#7a0c26" : "#0a57b5"}
          emissiveIntensity={0.45}
          roughness={0.14}
          metalness={0.35}
        />
      </mesh>

      {/* Mini-OS DOM interativo real embutido no ecrã via drei <Html transform> */}
      {!osModalOpen ? (
        <Html
          transform
          position={[screenAnchor.x, screenAnchor.y, screenAnchor.z + 0.005]}
          rotation={[-0.02, 0, 0]}
          distanceFactor={0.85}
          zIndexRange={[15, 1]}
          style={{
            width: "560px",
            height: "420px",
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
            onOpenWindow={onOpenWindow}
            onCloseWindow={onCloseWindow}
            onFocusWindow={onFocusWindow}
            onToggleCd={onToggleCd}
            onReplayBoot={onReplayBoot}
            onExpandModal={onExpandOs}
            onRequestFocusCrt={onSelectCrt}
          />
        </Html>
      ) : null}

      {/* Luz sutil emitida pela tela sobre o teclado na frente */}
      <pointLight
        position={[0, 1.05, 1.25]}
        color={rubyMode ? "#ff5c7c" : "#67d2ff"}
        intensity={reducedMotion ? 1.0 : 1.35}
        distance={3.6}
      />

      {/* Post-its colados na lateral do monitor */}
      <PostItNotes screenZ={screenAnchor.z} />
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
  pixelFilter,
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
  pixelFilter?: boolean;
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
    roughness: 0.34,
    metalness: 0.18,
    clearcoat: 0.65,
    pixelFilter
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
              <Outlines visible={lit} color={outlineColor} thickness={2.5} />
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
    camera.fov = isMobile ? 46 : 34;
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

    // Parallax leve no modo mesa; bem discreto no foco do CRT para facilitar cliques
    const pxAmp = dragLocked ? 0.04 : spot === "crt" ? 0.06 : 0.38;
    const pyAmp = dragLocked ? 0.02 : spot === "crt" ? 0.04 : 0.18;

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
   CONTEÚDO INTERNO DA CENA 3D (FÍSICA, ARRASTO E OBJETOS)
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
    reducedMotion,
    osModalOpen,
    resetSignal,
    onSelectSpot,
    onOpenWindow,
    onCloseWindow,
    onFocusWindow,
    onToggleCd,
    onCycleLava,
    onHoverHint,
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

  // Reseta posições da física quando usuário clica "Organizar Mesa" ou ativa reducedMotion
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
      // Toque/clique curto: dá um pulinho e abre a janela vinculada!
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

  const outlineColor = rubyMode ? "#e0142c" : "#0088ff";
  const bgColor = rubyMode ? "#fadfe7" : "#cde8ff";
  const fogColor = rubyMode ? "#f8d8e2" : "#c6e4ff";

  return (
    <>
      <color attach="background" args={[bgColor]} />
      <fog attach="fog" args={[fogColor, 11, 28]} />

      {/* Ambiente de estúdio cromado 100% procedural (reflexos nítidos azul-cromo, zero preto) */}
      <Environment resolution={256}>
        <color attach="background" args={[rubyMode ? "#ffb8ca" : "#8acaff"]} />
        <Lightformer
          form="rect"
          intensity={2.8}
          position={[0, 6, 3]}
          rotation={[Math.PI / 2.2, 0, 0]}
          scale={[14, 8, 1]}
          color="#ffffff"
        />
        <Lightformer
          form="rect"
          intensity={1.4}
          position={[0, -5, 2]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[14, 14, 1]}
          color={rubyMode ? "#ffccd8" : "#a8d9ff"}
        />
        <Lightformer
          form="ring"
          intensity={2.8}
          position={[-5, 3, 2]}
          rotation={[0, Math.PI / 2, 0]}
          scale={6}
          color={rubyMode ? "#ff688b" : "#3ecfff"}
        />
        <Lightformer
          form="rect"
          intensity={2.4}
          position={[6, 2.5, 1]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[10, 6, 1]}
          color={rubyMode ? "#ffc4d4" : "#9bd4ff"}
        />
        <Lightformer
          form="circle"
          intensity={2.0}
          position={[0, 2, -6]}
          scale={8}
          color="#ffffff"
        />
      </Environment>

      {/* Iluminação de estúdio clara com contraste nítido Y2K */}
      <hemisphereLight args={[0xffffff, rubyMode ? 0xeba8bc : 0x7ec2ff, 1.25]} />
      <directionalLight position={[4.5, 7.5, 5.5]} intensity={1.55} color="#ffffff" />
      <directionalLight position={[-5, 3.5, 2]} intensity={0.95} color={rubyMode ? "#ff82a0" : "#56ceff"} />

      {/* Mesa translúcida Y2K + grade espacial + cabos */}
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

      {/* 1. CENTRO: Monitor CRT Hero (crt.glb CC0) + Mini-OS Real */}
      <HeroCrtStation
        position={[-0.05, 0, -0.35]}
        lit={activeSection === "portfolio" || hoveredObj === "crt"}
        rubyMode={rubyMode}
        reducedMotion={reducedMotion}
        osModalOpen={osModalOpen}
        openWindows={openWindows}
        focusedWindow={focusedWindow}
        projects={projects}
        cdPlaying={cdPlaying}
        cdTurbo={cdTurbo}
        onHover={(s) => {
          setHoveredObj(s ? "crt" : null);
          onHoverHint(s ? "Monitor CRT · MBF-OS 2002 (clique para focar a tela)" : null, s ? "portfolio" : null);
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
        onReplayBoot={onReplayBoot}
        onExpandOs={onExpandOs}
      />

      {/* 2. FRENTE-CENTRO: Teclado CC0 (gato-keyboard.glb) -> Portfólio */}
      <DeskGlbProp
        model="/models/gato-keyboard.glb"
        size={1.45}
        position={[-0.08, 0, 1.06]}
        rotationY={0.02}
        tint={rubyMode ? "#ffe8ee" : "#e8f6ff"}
        pixelFilter
        lit={activeSection === "portfolio" || hoveredObj === "keyboard"}
        outlineColor={outlineColor}
        reducedMotion={reducedMotion}
        hoverLift={0.035}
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
        size={1.36}
        position={[1.86, 0, -0.55]}
        rotationY={-0.34}
        tint={rubyMode ? "#ffd8e2" : "#b8e4ff"}
        pixelFilter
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
        <mesh position={[-0.14, 0.34, 0.67]}>
          <sphereGeometry args={[0.024, 12, 12]} />
          <meshBasicMaterial color={rubyMode ? "#ff2442" : "#00f0ff"} />
        </mesh>
        <mesh position={[-0.14, 0.28, 0.67]}>
          <sphereGeometry args={[0.018, 12, 12]} />
          <meshBasicMaterial color="#7dffb2" />
        </mesh>
      </DeskGlbProp>

      {/* 4. DIREITA-FRENTE: Console CC0 (console.glb) -> Serviços */}
      <DeskGlbProp
        model="/models/console.glb"
        size={0.82}
        position={[1.42, 0, 0.46]}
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
        position={[2.18, 0, 0.78]}
        rotationY={-0.64}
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

      {/* 6. ESQUERDA-FUNDO: Lava Lamp translúcida procedural */}
      <LavaLamp
        position={[-2.04, 0, -0.62]}
        paletteIndex={lavaPalette}
        reducedMotion={reducedMotion}
        hovered={hoveredObj === "lava"}
        onHover={(s) => {
          setHoveredObj(s ? "lava" : null);
          onHoverHint(
            s ? `Lava Lamp (${LAVA_PALETTES[lavaPalette % LAVA_PALETTES.length].name}) · clique para trocar a cor` : null
          );
          if (s) y2kSound.playHover();
        }}
        onClick={(e) => {
          emitSparkleBurst(e.clientX, e.clientY, rubyMode);
          onCycleLava(e.clientX, e.clientY);
        }}
      />

      {/* 7. ESQUERDA-FRENTE: CD Holográfico giratório + Deck (5x cliques = Turbo!) */}
      <CdDeck
        position={[-1.82, 0, 0.64]}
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
                ? "CD Mix 2002 · MODO TURBO ATIVO ✦ (clique para pausar/tocar)"
                : "CD Mix 2002 · clique para tocar/pausar (segredo nos 5 cliques!)"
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
        position={[-1.18, 0, 1.15]}
        rotationY={0.34}
        rubyMode={rubyMode}
        reducedMotion={reducedMotion}
        hovered={activeSection === "contato" || hoveredObj === "nokia"}
        onHover={(s) => {
          setHoveredObj(s ? "nokia" : null);
          onHoverHint(s ? "Celular 2002 · clique para abrir Contato" : null, s ? "contato" : null);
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

      {/* 10. BOLHAS ESTOURÁVEIS + ESTRELAS CROMADAS FLUTUANTES */}
      <FloatingY2KAtmosphere
        rubyMode={rubyMode}
        turbo={cdTurbo}
        reducedMotion={reducedMotion}
        onBubblePop={(e) => {
          y2kSound.playBubblePop();
          emitSparkleBurst(e.clientX, e.clientY, rubyMode);
        }}
      />

      {/* Sombras suaves sobre a mesa de vidro */}
      <ContactShadows
        position={[0, 0.004, 0.15]}
        scale={9.2}
        resolution={512}
        blur={2.2}
        far={2.6}
        opacity={0.34}
        color={rubyMode ? "#7c1028" : "#155ca8"}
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
        toneMappingExposure: 0.98
      }}
      camera={{ fov: 34, near: 0.1, far: 80, position: [0.18, 2.38, 6.18] }}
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
