"use client";

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { DeskPhysicsWorld, type PhysicsBodyConfig } from "@/lib/y2k-physics";
import { y2kSound } from "@/lib/y2k-sound";
import { LAVA_PALETTES, type OsWindowId } from "./y2k-data";

/** Dispara explosão de estrelas 2D na posição do ponteiro na tela. */
export function emitSparkleBurst(clientX?: number, clientY?: number, ruby = false): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("mbf-sparkle-burst", {
      detail: {
        x: clientX ?? window.innerWidth * 0.5,
        y: clientY ?? window.innerHeight * 0.45,
        ruby
      }
    })
  );
}

/** Cria uma geometria 3D de estrela Y2K de 4 pontas (extrudada com chanfro). */
function createFourPointStarGeometry(outer = 0.24, inner = 0.068, depth = 0.055): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const pts = 8;
  for (let i = 0; i < pts; i++) {
    const angle = (i * Math.PI) / 4 - Math.PI / 2;
    const r = i % 2 === 0 ? outer : inner;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 2
  });
  geo.center();
  return geo;
}

/** Textura procedural da grade Y2K brilhante para o tampo de vidro da mesa. */
function makeDeskGridTexture(rubyMode: boolean): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 1024, 512);
  if (rubyMode) {
    grad.addColorStop(0, "#fff0f4");
    grad.addColorStop(0.5, "#ffd2de");
    grad.addColorStop(1, "#f7e8ff");
  } else {
    grad.addColorStop(0, "#e5f6ff");
    grad.addColorStop(0.5, "#bfe8ff");
    grad.addColorStop(1, "#e0f2ff");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Grade sutil estilo Y2K cyber desk com contraste nítido
  ctx.strokeStyle = rubyMode ? "rgba(216, 16, 46, 0.24)" : "rgba(0, 110, 235, 0.24)";
  ctx.lineWidth = 1.6;
  const step = 32;
  for (let x = 0; x <= 1024; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 0; y <= 512; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  // Cruzes de mira nos cantos
  ctx.strokeStyle = rubyMode ? "rgba(224, 20, 44, 0.35)" : "rgba(0, 114, 255, 0.34)";
  ctx.lineWidth = 2;
  for (const [cx, cy] of [
    [64, 64],
    [960, 64],
    [64, 448],
    [960, 448],
    [512, 256]
  ]) {
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy);
    ctx.lineTo(cx + 10, cy);
    ctx.moveTo(cx, cy - 10);
    ctx.lineTo(cx, cy + 10);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Textura holográfica arco-íris para o CD-ROM "MBF MIX 2002". */
function makeCdTexture(rubyMode: boolean): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const cx = 256;
  const cy = 256;

  // Base prateada cromada
  const base = ctx.createRadialGradient(cx, cy, 40, cx, cy, 256);
  base.addColorStop(0, "#ffffff");
  base.addColorStop(0.28, "#dbeeff");
  base.addColorStop(0.5, "#b7d7f6");
  base.addColorStop(0.75, "#eff7ff");
  base.addColorStop(1, "#8bb0d8");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  // Setores de difração arco-íris Y2K vibrantes
  const rainbow = ["#4ae3ff", "#6f80ff", "#ff62e6", "#45ffc7", "#ffe866", "#2ea9ff", "#c76bff", "#64f3ff"];
  for (let i = 0; i < 16; i++) {
    const a0 = (i / 16) * Math.PI * 2;
    const a1 = ((i + 1) / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, 248, a0, a1);
    ctx.closePath();
    ctx.fillStyle = rainbow[i % rainbow.length];
    ctx.globalAlpha = 0.4;
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Sulcos concêntricos sutis
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = 1;
  for (let r = 88; r <= 242; r += 9) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Anel impresso central
  ctx.beginPath();
  ctx.arc(cx, cy, 118, 0, Math.PI * 2);
  ctx.fillStyle = rubyMode ? "rgba(216, 16, 46, 0.88)" : "rgba(0, 108, 255, 0.86)";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();

  // Texto circular/estúdio no miolo
  ctx.fillStyle = "#ffffff";
  ctx.font = "italic 900 28px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("MBF MIX", cx, cy - 56);
  ctx.font = "bold 16px 'Courier New', monospace";
  ctx.fillText("Y2K AUDIO · 2002", cx, cy + 74);

  // Furo transparente/escuro no centro
  ctx.beginPath();
  ctx.arc(cx, cy, 42, 0, Math.PI * 2);
  ctx.fillStyle = "#e8f3ff";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#a5bdd8";
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Textura para etiqueta dos disquetes 3.5" lançáveis. */
function makeFloppyLabelTexture(title: string, subtitle: string, accent: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 256, 192);

  // Faixa superior aqua/Y2K
  const g = ctx.createLinearGradient(0, 0, 256, 0);
  g.addColorStop(0, accent);
  g.addColorStop(1, "#7ee2ff");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 48);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 16px 'Courier New', monospace";
  ctx.fillText("MBF-DISK 1.44MB", 14, 30);

  // Linhas pautadas da etiqueta
  ctx.strokeStyle = "#d4e6f7";
  ctx.lineWidth = 2;
  for (let y = 84; y <= 168; y += 28) {
    ctx.beginPath();
    ctx.moveTo(14, y);
    ctx.lineTo(242, y);
    ctx.stroke();
  }

  ctx.fillStyle = "#0a2547";
  ctx.font = "italic 900 26px Arial, sans-serif";
  ctx.fillText(title, 16, 106);

  ctx.fillStyle = "#2b629e";
  ctx.font = "bold 15px 'Courier New', monospace";
  ctx.fillText(subtitle, 16, 146);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Textura LCD retrô para o Game Boy Color translúcido. */
function makeGbcLcdTexture(rubyMode: boolean): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 224;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = rubyMode ? "#ffd8e0" : "#b8f4ff";
  ctx.fillRect(0, 0, 256, 224);

  // Scanlines sutis
  ctx.fillStyle = "rgba(0, 48, 82, 0.08)";
  for (let y = 0; y < 224; y += 4) ctx.fillRect(0, y, 256, 2);

  ctx.strokeStyle = rubyMode ? "#940822" : "#004e92";
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 236, 204);

  ctx.fillStyle = rubyMode ? "#8e041d" : "#003d7a";
  ctx.textAlign = "center";
  ctx.font = "italic 900 32px Arial, sans-serif";
  ctx.fillText("MBF 2002", 128, 84);

  ctx.font = "bold 18px 'Courier New', monospace";
  ctx.fillText("★ SERVIÇOS ★", 128, 128);
  ctx.font = "bold 14px 'Courier New', monospace";
  ctx.fillText("APERTE START", 128, 168);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Textura LCD iluminado ciano para o celular 2002 estilo Nokia. */
function makeNokiaLcdTexture(ringing: boolean, rubyMode: boolean): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = rubyMode ? "#ff9fb2" : "#74e8ff";
  ctx.fillRect(0, 0, 256, 192);

  // Barras de sinal e bateria
  ctx.fillStyle = "#042942";
  for (let i = 0; i < 4; i++) ctx.fillRect(14 + i * 9, 34 - i * 6, 6, 8 + i * 6);
  ctx.strokeStyle = "#042942";
  ctx.lineWidth = 3;
  ctx.strokeRect(204, 16, 34, 18);
  ctx.fillRect(209, 21, 22, 8);
  ctx.fillRect(238, 21, 4, 8);

  ctx.textAlign = "center";
  ctx.font = "bold 24px 'Courier New', monospace";
  ctx.fillText(ringing ? "CHAMANDO..." : "MBF-2002", 128, 92);
  ctx.font = "bold 18px 'Courier New', monospace";
  ctx.fillText(ringing ? "CONVERSAR 15M" : "CONTATO ★", 128, 130);
  ctx.font = "bold 14px 'Courier New', monospace";
  ctx.fillText("MENU        OK", 128, 174);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Textura para Post-its colados na moldura do CRT. */
function makePostItTexture(line1: string, line2: string, bg: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  // Faixa de cola mais escura no topo
  ctx.fillStyle = "rgba(0,0,0,0.06)";
  ctx.fillRect(0, 0, 256, 36);

  ctx.fillStyle = "#061d3d";
  ctx.textAlign = "center";
  ctx.font = "900 38px 'Courier New', monospace";
  ctx.fillText(line1, 128, 120);
  ctx.font = "900 30px 'Courier New', monospace";
  ctx.fillText(line2, 128, 174);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ============================================================================
   1. MESA TRANSLÚCIDA Y2K + CABOS AQUA + CHÃO CYBER GRID
   ============================================================================ */

export function Y2KDesk({ rubyMode }: { rubyMode: boolean }) {
  const gridTex = useMemo(() => makeDeskGridTexture(rubyMode), [rubyMode]);
  useEffect(() => () => gridTex.dispose(), [gridTex]);

  const cableGeos = useMemo(() => {
    const curves = [
      [
        [-0.08, 0.35, -1.05],
        [-0.25, 0.12, -1.35],
        [-0.55, -0.35, -1.65],
        [-0.85, -1.4, -1.85]
      ],
      [
        [1.95, 0.4, -1.05],
        [1.75, 0.14, -1.35],
        [1.55, -0.38, -1.65],
        [1.4, -1.4, -1.9]
      ],
      [
        [-0.1, 0.05, 0.65],
        [-0.15, 0.04, 0.15],
        [-0.4, 0.04, -0.75],
        [-0.5, -0.25, -1.55]
      ],
      [
        [-1.88, 0.06, 0.2],
        [-1.92, 0.04, -0.55],
        [-1.78, 0.04, -1.25],
        [-1.7, -0.75, -1.68]
      ]
    ];
    return curves.map((pts) => {
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
      return new THREE.TubeGeometry(curve, 36, 0.024, 8, false);
    });
  }, []);

  useEffect(() => () => cableGeos.forEach((g) => g.dispose()), [cableGeos]);

  const accent = rubyMode ? "#e83454" : "#1ca3ff";
  const padColor = rubyMode ? "#ff5c7c" : "#35b8ff";

  return (
    <group>
      {/* Tampo principal de vidro fosco azul gelo (topo em y = 0) */}
      <mesh position={[0, -0.055, 0.18]} receiveShadow>
        <boxGeometry args={[6.4, 0.11, 3.35]} />
        <meshPhysicalMaterial
          map={gridTex}
          color={rubyMode ? "#ffeef2" : "#e8f7ff"}
          roughness={0.18}
          metalness={0.08}
          clearcoat={0.9}
          clearcoatRoughness={0.12}
          transparent
          opacity={0.94}
        />
      </mesh>

      {/* Moldura cromada ao redor da mesa */}
      <mesh position={[0, -0.065, 1.865]}>
        <boxGeometry args={[6.48, 0.095, 0.055]} />
        <meshStandardMaterial color="#e6eff8" metalness={0.86} roughness={0.18} />
      </mesh>
      <mesh position={[0, -0.065, -1.505]}>
        <boxGeometry args={[6.48, 0.095, 0.055]} />
        <meshStandardMaterial color="#dce8f5" metalness={0.84} roughness={0.2} />
      </mesh>
      <mesh position={[-3.215, -0.065, 0.18]}>
        <boxGeometry args={[0.055, 0.095, 3.38]} />
        <meshStandardMaterial color="#e6eff8" metalness={0.86} roughness={0.18} />
      </mesh>
      <mesh position={[3.215, -0.065, 0.18]}>
        <boxGeometry args={[0.055, 0.095, 3.38]} />
        <meshStandardMaterial color="#e6eff8" metalness={0.86} roughness={0.18} />
      </mesh>

      {/* Filete luminoso frontal estilo hardware 2002 */}
      <mesh position={[0, -0.065, 1.898]}>
        <boxGeometry args={[5.8, 0.018, 0.01]} />
        <meshBasicMaterial color={accent} />
      </mesh>

      {/* Mousepad translúcido gel aqua à direita do teclado */}
      <mesh position={[1.05, 0.008, 1.08]} receiveShadow>
        <boxGeometry args={[0.88, 0.016, 0.78]} />
        <meshPhysicalMaterial
          color={padColor}
          roughness={0.22}
          metalness={0.05}
          clearcoat={1}
          transparent
          opacity={0.62}
        />
      </mesh>
      {/* Apoio de pulso gel translúcido */}
      <mesh position={[1.05, 0.025, 1.4]} rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.032, 0.56, 6, 12]} />
        <meshPhysicalMaterial
          color={rubyMode ? "#ff89a0" : "#70dbff"}
          roughness={0.12}
          clearcoat={1}
          transparent
          opacity={0.78}
        />
      </mesh>

      {/* Pés tubulares cromados */}
      {[
        [-2.85, -1.12, 1.55],
        [2.85, -1.12, 1.55],
        [-2.85, -1.12, -1.2],
        [2.85, -1.12, -1.2]
      ].map((pos, idx) => (
        <mesh key={idx} position={pos as [number, number, number]}>
          <cylinderGeometry args={[0.065, 0.052, 2.1, 16]} />
          <meshStandardMaterial color="#dde8f4" metalness={0.88} roughness={0.18} />
        </mesh>
      ))}

      {/* Cabos translúcidos azul Bondi saindo por trás da mesa */}
      {cableGeos.map((geo, i) => (
        <mesh key={i} geometry={geo} raycast={() => null}>
          <meshPhysicalMaterial
            color={i === 0 ? accent : rubyMode ? "#e87890" : "#40a8ff"}
            roughness={0.2}
            metalness={0.1}
            clearcoat={0.9}
            transparent
            opacity={0.76}
          />
        </mesh>
      ))}

      {/* Grade espacial de perspectiva ao fundo/chão do quarto Y2K */}
      <gridHelper
        args={[36, 36, rubyMode ? "#e4728a" : "#6ab7ff", rubyMode ? "#f5c2ce" : "#b9ddff"]}
        position={[0, -2.12, 0]}
      />
    </group>
  );
}

/* ============================================================================
   2. LAVA LAMP TRANSLÚCIDA PROCEDURAL (CLIQUE TROCA A PALETA)
   ============================================================================ */

export function LavaLamp({
  position,
  paletteIndex,
  reducedMotion,
  hovered,
  onHover,
  onClick
}: {
  position: [number, number, number];
  paletteIndex: number;
  reducedMotion: boolean;
  hovered: boolean;
  onHover: (state: boolean) => void;
  onClick: (e: ThreeEvent<MouseEvent>) => void;
}) {
  const pal = LAVA_PALETTES[paletteIndex % LAVA_PALETTES.length];
  const blobRefs = useRef<(THREE.Mesh | null)[]>([]);
  const groupRef = useRef<THREE.Group>(null);

  const blobs = useMemo(
    () => [
      { x: 0.02, z: 0.01, r: 0.088, speed: 0.55, phase: 0.0, amp: 0.28 },
      { x: -0.05, z: 0.03, r: 0.072, speed: 0.72, phase: 1.4, amp: 0.3 },
      { x: 0.04, z: -0.04, r: 0.065, speed: 0.63, phase: 2.8, amp: 0.26 },
      { x: -0.02, z: -0.03, r: 0.078, speed: 0.48, phase: 4.1, amp: 0.31 },
      { x: 0.03, z: 0.04, r: 0.055, speed: 0.88, phase: 5.2, amp: 0.27 },
      { x: -0.03, z: 0.01, r: 0.06, speed: 0.67, phase: 2.1, amp: 0.24 }
    ],
    []
  );

  useFrame(({ clock }, delta) => {
    if (groupRef.current) {
      const targetScale = hovered && !reducedMotion ? 1.055 : 1;
      const s = THREE.MathUtils.damp(groupRef.current.scale.x, targetScale, 8, delta);
      groupRef.current.scale.setScalar(s);
    }
    if (reducedMotion) return;
    const t = clock.elapsedTime * (hovered ? 1.9 : 1.0);
    blobs.forEach((b, i) => {
      const m = blobRefs.current[i];
      if (!m) return;
      const y = 0.68 + Math.sin(t * b.speed + b.phase) * b.amp;
      m.position.set(
        b.x + Math.cos(t * 0.4 + b.phase) * 0.032,
        y,
        b.z + Math.sin(t * 0.35 + b.phase) * 0.032
      );
      const squash = 1 + Math.sin(t * b.speed * 2 + b.phase) * 0.16;
      m.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
    });
  });

  return (
    <group
      ref={groupRef}
      position={position}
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
      {/* Base cromada cônica */}
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[0.13, 0.23, 0.24, 28]} />
        <meshStandardMaterial color="#e8f1fa" metalness={0.92} roughness={0.14} />
      </mesh>
      <mesh position={[0, 0.27, 0]}>
        <cylinderGeometry args={[0.165, 0.13, 0.08, 28]} />
        <meshStandardMaterial color="#d4e4f4" metalness={0.9} roughness={0.16} />
      </mesh>

      {/* Núcleo luminoso na base */}
      <mesh position={[0, 0.33, 0]}>
        <cylinderGeometry args={[0.14, 0.14, 0.04, 20]} />
        <meshBasicMaterial color={pal.waxB} />
      </mesh>

      {/* Bolhas de cera brilhantes internas */}
      {blobs.map((b, i) => (
        <mesh
          key={i}
          ref={(el) => {
            blobRefs.current[i] = el;
          }}
          position={[b.x, 0.56 + i * 0.09, b.z]}
        >
          <sphereGeometry args={[b.r, 18, 18]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? pal.waxA : pal.waxB}
            emissive={i % 2 === 0 ? pal.waxA : pal.waxB}
            emissiveIntensity={hovered ? 1.75 : 1.25}
            roughness={0.14}
          />
        </mesh>
      ))}

      {/* Garrafa de vidro translúcido aqua */}
      <mesh position={[0, 0.72, 0]}>
        <cylinderGeometry args={[0.12, 0.21, 0.84, 28, 1, false]} />
        <meshPhysicalMaterial
          color={pal.glass}
          roughness={0.08}
          metalness={0.06}
          clearcoat={1}
          clearcoatRoughness={0.05}
          transparent
          opacity={0.44}
          depthWrite={false}
        />
      </mesh>

      {/* Tampa cromada */}
      <mesh position={[0, 1.22, 0]}>
        <cylinderGeometry args={[0.075, 0.125, 0.18, 28]} />
        <meshStandardMaterial color="#edf4fc" metalness={0.94} roughness={0.12} />
      </mesh>

      {/* Brilho suave local */}
      <pointLight position={[0, 0.72, 0.1]} color={pal.glow} intensity={hovered ? 2.6 : 1.5} distance={3.5} />
    </group>
  );
}

/* ============================================================================
   3. CD-ROM HOLOGRÁFICO GIRATÓRIO + DECK AQUA (EASTER EGG 5 CLIQUES)
   ============================================================================ */

export function CdDeck({
  position,
  playing,
  turbo,
  rubyMode,
  reducedMotion,
  hovered,
  onHover,
  onClick
}: {
  position: [number, number, number];
  playing: boolean;
  turbo: boolean;
  rubyMode: boolean;
  reducedMotion: boolean;
  hovered: boolean;
  onHover: (state: boolean) => void;
  onClick: (e: ThreeEvent<MouseEvent>) => void;
}) {
  const discRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const barsRef = useRef<(THREE.Mesh | null)[]>([]);

  const cdTex = useMemo(() => makeCdTexture(rubyMode), [rubyMode]);
  useEffect(() => () => cdTex.dispose(), [cdTex]);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    if (discRef.current) {
      if (!reducedMotion) {
        const speed = turbo ? 7.5 : playing ? 2.8 : hovered ? 1.2 : 0.32;
        discRef.current.rotation.y -= delta * speed;
      }
      const targetY = turbo && !reducedMotion ? 0.34 + Math.sin(t * 3.5) * 0.045 : hovered && !reducedMotion ? 0.13 : 0.095;
      discRef.current.position.y = THREE.MathUtils.damp(discRef.current.position.y, targetY, 8, delta);
      const targetTilt = turbo && !reducedMotion ? 0.24 : 0;
      discRef.current.rotation.x = THREE.MathUtils.damp(discRef.current.rotation.x, targetTilt, 6, delta);
    }
    if (ringRef.current && turbo && !reducedMotion) {
      ringRef.current.rotation.z = t * 1.8;
    }
    // Barras do equalizador LED
    barsRef.current.forEach((bar, i) => {
      if (!bar) return;
      const targetH =
        reducedMotion
          ? playing
            ? 0.65
            : 0.2
          : playing
            ? 0.25 + Math.abs(Math.sin(t * (turbo ? 12 : 6.5) + i * 0.9)) * 1.15
            : 0.18;
      bar.scale.y = THREE.MathUtils.damp(bar.scale.y, targetH, 12, delta);
    });
  });

  const ledColor = turbo ? "#ff5ce6" : rubyMode ? "#ff2a50" : "#00d4ff";

  return (
    <group
      position={position}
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
      {/* Base translúcida de acrílico azul gelo */}
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.52, 0.56, 0.08, 36]} />
        <meshPhysicalMaterial
          color={rubyMode ? "#ff9fb2" : "#7ad2ff"}
          roughness={0.14}
          metalness={0.08}
          clearcoat={1}
          transparent
          opacity={0.78}
        />
      </mesh>

      {/* Aro cromado superior */}
      <mesh position={[0, 0.082, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.48, 0.018, 12, 48]} />
        <meshStandardMaterial color="#eef5fc" metalness={0.92} roughness={0.12} />
      </mesh>

      {/* Eixo central cromado */}
      <mesh position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.055, 0.068, 0.08, 20]} />
        <meshStandardMaterial color="#f0f7ff" metalness={0.94} roughness={0.1} />
      </mesh>

      {/* Disco CD holográfico */}
      <group ref={discRef} position={[0, 0.095, 0]}>
        <mesh>
          <cylinderGeometry args={[0.43, 0.43, 0.014, 48]} />
          <meshPhysicalMaterial
            map={cdTex}
            metalness={0.72}
            roughness={0.16}
            clearcoat={1}
            clearcoatRoughness={0.08}
            iridescence={1}
            iridescenceIOR={1.45}
          />
        </mesh>
        {/* Halo holográfico no modo Turbo (easter egg 5x) */}
        {turbo ? (
          <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.52, 0.014, 10, 48]} />
            <meshBasicMaterial color="#67f0ff" />
          </mesh>
        ) : null}
      </group>

      {/* Mini equalizador LED frontal */}
      <group position={[0, 0.04, 0.52]}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh
            key={i}
            ref={(el) => {
              barsRef.current[i] = el;
            }}
            position={[(i - 2.5) * 0.055, 0.03, 0]}
          >
            <boxGeometry args={[0.032, 0.09, 0.025]} />
            <meshBasicMaterial color={i % 2 === 0 ? ledColor : "#ffffff"} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/* ============================================================================
   4. GAME BOY COLOR TRANSLÚCIDO (ATOMIC ICE BLUE) — SERVIÇOS
   ============================================================================ */

export function GameBoyColor({
  position,
  rotationY,
  rubyMode,
  reducedMotion,
  hovered,
  onHover,
  onClick
}: {
  position: [number, number, number];
  rotationY: number;
  rubyMode: boolean;
  reducedMotion: boolean;
  hovered: boolean;
  onHover: (state: boolean) => void;
  onClick: (e: ThreeEvent<MouseEvent>) => void;
}) {
  const ref = useRef<THREE.Group>(null);
  const lcdTex = useMemo(() => makeGbcLcdTexture(rubyMode), [rubyMode]);
  useEffect(() => () => lcdTex.dispose(), [lcdTex]);

  useFrame((_, delta) => {
    if (!ref.current) return;
    const targetY = hovered && !reducedMotion ? 0.07 : 0;
    ref.current.position.y = THREE.MathUtils.damp(ref.current.position.y, targetY, 9, delta);
  });

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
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
      <group ref={ref}>
        {/* Inclinado num mini suporte acrílico */}
        <group position={[0, 0.34, 0]} rotation={[-0.28, 0, 0]}>
          {/* Placa de circuito interna visível através da carcaça translúcida */}
          <mesh position={[0, -0.02, -0.015]}>
            <boxGeometry args={[0.36, 0.58, 0.025]} />
            <meshStandardMaterial color="#0b465c" roughness={0.45} metalness={0.35} />
          </mesh>
          <mesh position={[-0.07, -0.1, 0.005]}>
            <boxGeometry args={[0.1, 0.1, 0.015]} />
            <meshStandardMaterial color="#1b2638" roughness={0.3} metalness={0.5} />
          </mesh>

          {/* Carcaça Atomic Ice Blue translúcida */}
          <mesh>
            <boxGeometry args={[0.44, 0.68, 0.12]} />
            <meshPhysicalMaterial
              color={rubyMode ? "#ff4c6e" : "#25a8ff"}
              roughness={0.14}
              metalness={0.06}
              clearcoat={1}
              transparent
              opacity={0.62}
            />
          </mesh>

          {/* Moldura escura da tela */}
          <mesh position={[0, 0.145, 0.062]}>
            <boxGeometry args={[0.37, 0.28, 0.012]} />
            <meshStandardMaterial color="#1c273a" roughness={0.3} metalness={0.4} />
          </mesh>

          {/* Tela LCD retroiluminada */}
          <mesh position={[0, 0.145, 0.07]}>
            <planeGeometry args={[0.29, 0.23]} />
            <meshBasicMaterial map={lcdTex} />
          </mesh>

          {/* LED Power vermelho */}
          <mesh position={[-0.155, 0.17, 0.07]}>
            <sphereGeometry args={[0.012, 10, 10]} />
            <meshBasicMaterial color="#ff2442" />
          </mesh>

          {/* Direcional D-Pad */}
          <mesh position={[-0.115, -0.12, 0.068]}>
            <boxGeometry args={[0.11, 0.036, 0.024]} />
            <meshStandardMaterial color="#1f2d42" roughness={0.35} />
          </mesh>
          <mesh position={[-0.115, -0.12, 0.068]}>
            <boxGeometry args={[0.036, 0.11, 0.024]} />
            <meshStandardMaterial color="#1f2d42" roughness={0.35} />
          </mesh>

          {/* Botões A e B */}
          <mesh position={[0.125, -0.09, 0.068]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.032, 0.032, 0.024, 16]} />
            <meshStandardMaterial color={rubyMode ? "#ffffff" : "#ff52b8"} roughness={0.22} metalness={0.2} />
          </mesh>
          <mesh position={[0.055, -0.14, 0.068]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.032, 0.032, 0.024, 16]} />
            <meshStandardMaterial color={rubyMode ? "#ffcad4" : "#56f0ff"} roughness={0.22} metalness={0.2} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/* ============================================================================
   5. CELULAR NOKIA 2002 CROMADO/ICE — CONTATO
   ============================================================================ */

export function NokiaPhone({
  position,
  rotationY,
  rubyMode,
  reducedMotion,
  hovered,
  onHover,
  onClick
}: {
  position: [number, number, number];
  rotationY: number;
  rubyMode: boolean;
  reducedMotion: boolean;
  hovered: boolean;
  onHover: (state: boolean) => void;
  onClick: (e: ThreeEvent<MouseEvent>) => void;
}) {
  const ref = useRef<THREE.Group>(null);
  const [ringing, setRinging] = useState(false);
  const ringUntil = useRef(0);

  const lcdTex = useMemo(() => makeNokiaLcdTexture(ringing, rubyMode), [ringing, rubyMode]);
  useEffect(() => () => lcdTex.dispose(), [lcdTex]);

  useFrame(({ clock }, delta) => {
    if (!ref.current) return;
    const now = performance.now();
    if (ringing && now > ringUntil.current) setRinging(false);
    const vib = ringing && !reducedMotion ? Math.sin(clock.elapsedTime * 55) * 0.025 : 0;
    ref.current.position.x = vib;
    const targetY = hovered && !reducedMotion ? 0.045 : 0;
    ref.current.position.y = THREE.MathUtils.damp(ref.current.position.y, targetY, 10, delta);
  });

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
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
        setRinging(true);
        ringUntil.current = performance.now() + 1300;
        y2kSound.playNokiaPing();
        onClick(e);
      }}
    >
      <group ref={ref}>
        {/* Deitado levemente elevado na frente-esquerda da mesa */}
        <group position={[0, 0.062, 0]} rotation={[-Math.PI / 2 + 0.14, 0, 0]}>
          {/* Corpo principal azul cromo 2002 */}
          <mesh>
            <boxGeometry args={[0.28, 0.62, 0.095]} />
            <meshPhysicalMaterial
              color={rubyMode ? "#b51232" : "#0f63c8"}
              roughness={0.22}
              metalness={0.48}
              clearcoat={1}
            />
          </mesh>
          {/* Faceplate prateado cromado */}
          <mesh position={[0, 0, 0.048]}>
            <boxGeometry args={[0.245, 0.56, 0.015]} />
            <meshStandardMaterial color="#edf4fc" metalness={0.86} roughness={0.16} />
          </mesh>
          {/* Visor LCD ciano iluminado */}
          <mesh position={[0, 0.12, 0.058]}>
            <planeGeometry args={[0.19, 0.145]} />
            <meshBasicMaterial map={lcdTex} />
          </mesh>
          {/* Botão central azul gel */}
          <mesh position={[0, 0.015, 0.06]}>
            <boxGeometry args={[0.1, 0.042, 0.018]} />
            <meshPhysicalMaterial color={rubyMode ? "#ff4d6d" : "#22b8ff"} roughness={0.14} clearcoat={1} />
          </mesh>
          {/* Teclado 3x4 translúcido */}
          {[0, 1, 2, 3].map((row) =>
            [-1, 0, 1].map((col) => (
              <mesh key={`${row}-${col}`} position={[col * 0.066, -0.055 - row * 0.055, 0.06]}>
                <boxGeometry args={[0.046, 0.032, 0.014]} />
                <meshStandardMaterial color="#d2e8ff" emissive={rubyMode ? "#ff5c7c" : "#35beff"} emissiveIntensity={0.35} roughness={0.25} />
              </mesh>
            ))
          )}
        </group>
      </group>
    </group>
  );
}

/* ============================================================================
   6. POST-ITS COLADOS NA LATERAL DO CRT
   ============================================================================ */

export function PostItNotes({ screenZ = 0.78 }: { screenZ?: number }) {
  const texA = useMemo(() => makePostItTexture("MBF 2002", "★ STUDIO", "#fff48f"), []);
  const texB = useMemo(() => makePostItTexture("DICA:", "CD 5x ♪", "#9ff5ff"), []);
  useEffect(() => {
    return () => {
      texA.dispose();
      texB.dispose();
    };
  }, [texA, texB]);

  return (
    <group>
      <mesh position={[-0.78, 1.58, screenZ + 0.05]} rotation={[-0.04, 0.16, 0.12]}>
        <planeGeometry args={[0.27, 0.27]} />
        <meshStandardMaterial map={texA} roughness={0.65} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0.77, 0.78, screenZ + 0.05]} rotation={[-0.04, -0.14, -0.09]}>
        <planeGeometry args={[0.25, 0.25]} />
        <meshStandardMaterial map={texB} roughness={0.65} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/* ============================================================================
   7. OBJETOS ARRASTÁVEIS & LANÇÁVEIS COM FÍSICA LEVE (DISQUETES, MOUSE, ESTRELA)
   ============================================================================ */

export const THROWABLE_CONFIGS: readonly (PhysicsBodyConfig & {
  kind: "floppy" | "mouse" | "star";
  label: string;
  subtitle?: string;
  color: string;
  windowId?: OsWindowId;
})[] = [
  {
    id: "floppy-portfolio",
    kind: "floppy",
    label: "PORTFÓLIO",
    subtitle: "CASES.ZIP",
    color: "#22a7ff",
    windowId: "portfolio",
    homePos: [-0.98, 0.03, 0.56],
    homeRotY: 0.28,
    radius: 0.25,
    halfHeight: 0.022
  },
  {
    id: "floppy-sobre",
    kind: "floppy",
    label: "SOBRE",
    subtitle: "FELIPE.TXT",
    color: "#3fe2ff",
    windowId: "sobre",
    homePos: [-1.42, 0.03, -0.05],
    homeRotY: -0.35,
    radius: 0.25,
    halfHeight: 0.022
  },
  {
    id: "floppy-contato",
    kind: "floppy",
    label: "CONTATO",
    subtitle: "CAL15M.COM",
    color: "#8f98ff",
    windowId: "contato",
    homePos: [0.88, 0.03, 0.44],
    homeRotY: -0.22,
    radius: 0.25,
    halfHeight: 0.022
  },
  {
    id: "imac-mouse",
    kind: "mouse",
    label: "Mouse Gel G3",
    color: "#2ebdff",
    homePos: [1.06, 0.09, 1.04],
    homeRotY: -0.1,
    radius: 0.22,
    halfHeight: 0.075,
    bounciness: 0.56
  },
  {
    id: "chrome-star",
    kind: "star",
    label: "Estrela Cromada",
    color: "#ffffff",
    homePos: [1.66, 0.1, 1.24],
    homeRotY: 0.42,
    radius: 0.23,
    halfHeight: 0.065,
    bounciness: 0.62
  }
];

function FloppyMesh({
  color,
  title,
  subtitle,
  rubyMode,
  hovered
}: {
  color: string;
  title: string;
  subtitle: string;
  rubyMode: boolean;
  hovered: boolean;
}) {
  const accent = rubyMode ? "#e0142c" : color;
  const labelTex = useMemo(() => makeFloppyLabelTexture(title, subtitle, accent), [title, subtitle, accent]);
  useEffect(() => () => labelTex.dispose(), [labelTex]);

  return (
    <group>
      {/* Corpo translúcido 3.5" */}
      <mesh>
        <boxGeometry args={[0.42, 0.036, 0.44]} />
        <meshPhysicalMaterial
          color={accent}
          roughness={0.18}
          metalness={0.08}
          clearcoat={1}
          transparent
          opacity={0.78}
          emissive={hovered ? accent : "#000000"}
          emissiveIntensity={hovered ? 0.3 : 0}
        />
      </mesh>
      {/* Trava metálica deslizante cromada */}
      <mesh position={[0.02, 0.02, -0.13]}>
        <boxGeometry args={[0.24, 0.012, 0.16]} />
        <meshStandardMaterial color="#f0f6ff" metalness={0.95} roughness={0.12} />
      </mesh>
      {/* Fenda escura na trava */}
      <mesh position={[0.07, 0.027, -0.13]}>
        <boxGeometry args={[0.055, 0.004, 0.11]} />
        <meshStandardMaterial color="#1a2c44" roughness={0.6} />
      </mesh>
      {/* Etiqueta de papel impressa */}
      <mesh position={[0, 0.02, 0.085]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.32, 0.23]} />
        <meshStandardMaterial map={labelTex} roughness={0.55} />
      </mesh>
    </group>
  );
}

function ImacMouseMesh({ rubyMode, hovered }: { rubyMode: boolean; hovered: boolean }) {
  const tint = rubyMode ? "#ff4064" : "#25b8ff";
  return (
    <group>
      {/* Base branca arredondada */}
      <mesh position={[0, -0.02, 0]}>
        <cylinderGeometry args={[0.175, 0.165, 0.075, 28]} />
        <meshStandardMaterial color="#f2f7fd" roughness={0.28} metalness={0.12} />
      </mesh>
      {/* Cúpula translúcida estilo iMac G3 */}
      <mesh position={[0, 0.018, 0]} scale={[1, 0.56, 1]}>
        <sphereGeometry args={[0.18, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
        <meshPhysicalMaterial
          color={tint}
          roughness={0.1}
          clearcoat={1}
          transparent
          opacity={0.68}
          emissive={hovered ? tint : "#000000"}
          emissiveIntensity={hovered ? 0.3 : 0}
        />
      </mesh>
      {/* Botão branco translúcido frontal */}
      <mesh position={[0, 0.052, -0.065]}>
        <boxGeometry args={[0.14, 0.028, 0.11]} />
        <meshPhysicalMaterial color="#ffffff" roughness={0.12} clearcoat={1} transparent opacity={0.85} />
      </mesh>
    </group>
  );
}

export function ThrowableDeskProps({
  world,
  rubyMode,
  reducedMotion,
  activeDragId,
  onStartDrag,
  onHoverLabel,
  onClickWindow
}: {
  world: DeskPhysicsWorld;
  rubyMode: boolean;
  reducedMotion: boolean;
  activeDragId: string | null;
  onStartDrag: (id: string, e: ThreeEvent<PointerEvent>) => void;
  onHoverLabel: (label: string | null) => void;
  onClickWindow: (win: OsWindowId) => void;
}) {
  const refs = useRef<Record<string, THREE.Group | null>>({});
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const starGeo = useMemo(() => createFourPointStarGeometry(0.24, 0.072, 0.055), []);
  useEffect(() => () => starGeo.dispose(), [starGeo]);

  useFrame((_, delta) => {
    if (!reducedMotion) {
      world.step(delta);
    }
    for (const c of THROWABLE_CONFIGS) {
      const g = refs.current[c.id];
      const b = world.bodies.get(c.id);
      if (!g || !b) continue;
      g.position.set(b.x, b.y, b.z);
      g.rotation.set(b.rotX, b.rotY, b.rotZ);
    }
  });

  return (
    <group>
      {THROWABLE_CONFIGS.map((item) => {
        const isHovered = hoveredId === item.id || activeDragId === item.id;
        return (
          <group
            key={item.id}
            ref={(el) => {
              refs.current[item.id] = el;
            }}
            position={item.homePos}
            rotation={[0, item.homeRotY, 0]}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHoveredId(item.id);
              onHoverLabel(`${item.label} · arraste e lance!`);
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              setHoveredId((curr) => (curr === item.id ? null : curr));
              onHoverLabel(null);
            }}
            onPointerDown={(e) => {
              e.stopPropagation();
              if (reducedMotion) {
                if (item.windowId) onClickWindow(item.windowId);
                return;
              }
              onStartDrag(item.id, e);
            }}
          >
            {item.kind === "floppy" ? (
              <FloppyMesh
                color={item.color}
                title={item.label}
                subtitle={item.subtitle ?? "MBF"}
                rubyMode={rubyMode}
                hovered={isHovered}
              />
            ) : item.kind === "mouse" ? (
              <ImacMouseMesh rubyMode={rubyMode} hovered={isHovered} />
            ) : (
              <mesh geometry={starGeo} rotation={[Math.PI / 2, 0, 0]}>
                <meshPhysicalMaterial
                  color={rubyMode ? "#ffe8ef" : "#eef8ff"}
                  metalness={0.84}
                  roughness={0.14}
                  clearcoat={1}
                  emissive={isHovered ? (rubyMode ? "#ff2a50" : "#40c8ff") : (rubyMode ? "#661428" : "#1c60a8")}
                  emissiveIntensity={isHovered ? 0.55 : 0.2}
                />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}

/* ============================================================================
   8. ATMOSFERA Y2K: BOLHAS ESTOURÁVEIS + ESTRELAS CROMADAS FLUTUANTES
   ============================================================================ */

export function FloatingY2KAtmosphere({
  rubyMode,
  turbo,
  reducedMotion,
  onBubblePop
}: {
  rubyMode: boolean;
  turbo: boolean;
  reducedMotion: boolean;
  onBubblePop: (e: ThreeEvent<MouseEvent>) => void;
}) {
  const starGeo = useMemo(() => createFourPointStarGeometry(0.19, 0.052, 0.036), []);
  useEffect(() => () => starGeo.dispose(), [starGeo]);

  const bubbles = useMemo(
    () => [
      { x: -2.85, y: 1.15, z: -0.9, r: 0.16, speed: 0.32, phase: 0.2 },
      { x: -2.55, y: 2.05, z: 0.25, r: 0.11, speed: 0.44, phase: 1.4 },
      { x: -1.55, y: 2.35, z: -1.1, r: 0.14, speed: 0.28, phase: 2.6 },
      { x: 1.35, y: 2.45, z: -1.0, r: 0.13, speed: 0.36, phase: 3.1 },
      { x: 2.75, y: 1.65, z: -0.5, r: 0.17, speed: 0.29, phase: 4.5 },
      { x: 2.95, y: 0.95, z: 0.65, r: 0.12, speed: 0.41, phase: 5.2 },
      { x: -3.0, y: 0.65, z: 0.85, r: 0.13, speed: 0.38, phase: 0.9 },
      { x: 0.45, y: 2.6, z: -1.45, r: 0.15, speed: 0.25, phase: 1.9 },
      { x: -0.85, y: 2.55, z: -1.35, r: 0.1, speed: 0.47, phase: 3.8 },
      { x: 2.35, y: 2.2, z: 0.2, r: 0.12, speed: 0.34, phase: 2.2 }
    ],
    []
  );

  const stars = useMemo(
    () => [
      { pos: [-2.55, 1.85, -0.95] as [number, number, number], s: 1.05, phase: 0.4 },
      { pos: [2.48, 1.92, -0.85] as [number, number, number], s: 1.12, phase: 1.7 },
      { pos: [-1.42, 2.02, -0.65] as [number, number, number], s: 0.72, phase: 2.8 },
      { pos: [1.38, 1.98, -0.6] as [number, number, number], s: 0.78, phase: 3.9 },
      { pos: [-2.78, 1.2, 0.32] as [number, number, number], s: 0.68, phase: 4.7 },
      { pos: [2.72, 1.28, 0.35] as [number, number, number], s: 0.75, phase: 5.4 },
      { pos: [0.02, 2.22, -0.85] as [number, number, number], s: 0.82, phase: 1.1 }
    ],
    []
  );

  const bubbleRefs = useRef<(THREE.Mesh | null)[]>([]);
  const starRefs = useRef<(THREE.Mesh | null)[]>([]);
  const poppedUntil = useRef<number[]>(bubbles.map(() => 0));

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const now = performance.now();
    const boost = turbo ? 1.8 : 1;

    bubbles.forEach((b, i) => {
      const m = bubbleRefs.current[i];
      if (!m) return;
      const isPopped = now < poppedUntil.current[i];
      const targetScale = isPopped ? 0.001 : 1;
      const sc = THREE.MathUtils.damp(m.scale.x, targetScale, 12, delta);
      m.scale.setScalar(sc);
      if (reducedMotion) return;
      const cycle = ((t * b.speed * boost + b.phase) % 3.2) / 3.2;
      m.position.y = 0.45 + cycle * 2.45;
      m.position.x = b.x + Math.sin(t * 0.9 + b.phase) * 0.14;
    });

    if (reducedMotion) return;
    stars.forEach((st, i) => {
      const m = starRefs.current[i];
      if (!m) return;
      m.rotation.y = t * (0.85 * boost) + st.phase;
      m.rotation.z = Math.sin(t * 0.7 + st.phase) * 0.22;
      m.position.y = st.pos[1] + Math.sin(t * 1.1 + st.phase) * 0.1;
    });
  });

  return (
    <group>
      {/* Bolhas iridescentes clicáveis */}
      {bubbles.map((b, i) => (
        <mesh
          key={`bubble-${i}`}
          ref={(el) => {
            bubbleRefs.current[i] = el;
          }}
          position={[b.x, b.y, b.z]}
          onClick={(e) => {
            e.stopPropagation();
            poppedUntil.current[i] = performance.now() + 1800;
            onBubblePop(e);
          }}
        >
          <sphereGeometry args={[b.r, 20, 20]} />
          <meshPhysicalMaterial
            color={rubyMode ? "#ffd1df" : "#d8f4ff"}
            roughness={0.04}
            metalness={0.1}
            clearcoat={1}
            iridescence={1}
            iridescenceIOR={1.33}
            transparent
            opacity={0.44}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* Estrelas metálicas cromadas de 4 pontas */}
      {stars.map((st, i) => (
        <mesh
          key={`star-${i}`}
          ref={(el) => {
            starRefs.current[i] = el;
          }}
          geometry={starGeo}
          position={st.pos}
          scale={st.s}
          raycast={() => null}
        >
          <meshPhysicalMaterial
            color={rubyMode ? "#ffdce8" : "#d8eeff"}
            metalness={0.86}
            roughness={0.12}
            clearcoat={1}
            emissive={turbo ? (rubyMode ? "#ff2a50" : "#3cc9ff") : (rubyMode ? "#801830" : "#1862b8")}
            emissiveIntensity={turbo ? 0.62 : 0.34}
          />
        </mesh>
      ))}
    </group>
  );
}
