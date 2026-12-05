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

/** Cria uma geometria 3D de estrela Y2K de 4 pontas (extrudada com chanfro nítido). */
function createFourPointStarGeometry(outer = 0.24, inner = 0.062, depth = 0.052): THREE.ExtrudeGeometry {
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
    bevelThickness: 0.02,
    bevelSize: 0.015,
    bevelSegments: 3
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
    grad.addColorStop(0, "#ffe8ef");
    grad.addColorStop(0.5, "#f8bfd0");
    grad.addColorStop(1, "#ffebf2");
  } else {
    grad.addColorStop(0, "#dbf2ff");
    grad.addColorStop(0.5, "#a9dcff");
    grad.addColorStop(1, "#d2eeff");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Grade técnica estilo hardware cyber 2002
  ctx.strokeStyle = rubyMode ? "rgba(180, 12, 42, 0.22)" : "rgba(0, 92, 212, 0.22)";
  ctx.lineWidth = 1.4;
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

  // Sub-grade fina de brilho branco
  ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= 1024; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }

  // Cruzes de mira Y2K nos cantos e centro
  ctx.strokeStyle = rubyMode ? "rgba(216, 16, 46, 0.45)" : "rgba(0, 108, 245, 0.45)";
  ctx.lineWidth = 2.2;
  for (const [cx, cy] of [
    [64, 64],
    [960, 64],
    [64, 448],
    [960, 448],
    [512, 256]
  ]) {
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy);
    ctx.lineTo(cx + 12, cy);
    ctx.moveTo(cx, cy - 12);
    ctx.lineTo(cx, cy + 12);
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

  // Base cromada espelhada
  const base = ctx.createRadialGradient(cx, cy, 42, cx, cy, 256);
  base.addColorStop(0, "#ffffff");
  base.addColorStop(0.26, "#cfe9ff");
  base.addColorStop(0.52, "#9ec8f2");
  base.addColorStop(0.76, "#e8f6ff");
  base.addColorStop(1, "#6c98cc");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  // Setores de difração arco-íris Y2K intensos e saturados
  const rainbow = ["#00d8ff", "#4858ff", "#ff2ed6", "#00f0a8", "#ffd426", "#0088ff", "#a838ff", "#1ceaff"];
  for (let i = 0; i < 16; i++) {
    const a0 = (i / 16) * Math.PI * 2;
    const a1 = ((i + 1) / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, 248, a0, a1);
    ctx.closePath();
    ctx.fillStyle = rainbow[i % rainbow.length];
    ctx.globalAlpha = 0.72;
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Sulcos concêntricos
  ctx.strokeStyle = "rgba(255,255,255,0.52)";
  ctx.lineWidth = 1.2;
  for (let r = 88; r <= 242; r += 8) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Anel impresso central
  ctx.beginPath();
  ctx.arc(cx, cy, 118, 0, Math.PI * 2);
  ctx.fillStyle = rubyMode ? "rgba(204, 12, 42, 0.92)" : "rgba(0, 92, 232, 0.9)";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "italic 900 28px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("MBF MIX", cx, cy - 54);
  ctx.font = "bold 16px 'Courier New', monospace";
  ctx.fillText("Y2K AUDIO · 2002", cx, cy + 74);

  // Furo transparente/central
  ctx.beginPath();
  ctx.arc(cx, cy, 42, 0, Math.PI * 2);
  ctx.fillStyle = "#d8ebff";
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#7ea6d4";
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

  const g = ctx.createLinearGradient(0, 0, 256, 0);
  g.addColorStop(0, accent);
  g.addColorStop(1, "#66dcff");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 50);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 15px 'Courier New', monospace";
  ctx.fillText("MBF-DISK 1.44MB", 14, 31);

  ctx.strokeStyle = "#cde2f7";
  ctx.lineWidth = 2;
  for (let y = 84; y <= 168; y += 28) {
    ctx.beginPath();
    ctx.moveTo(14, y);
    ctx.lineTo(242, y);
    ctx.stroke();
  }

  ctx.fillStyle = "#061f42";
  ctx.font = "italic 900 26px Arial, sans-serif";
  ctx.fillText(title, 16, 108);

  ctx.fillStyle = "#1b5596";
  ctx.font = "bold 15px 'Courier New', monospace";
  ctx.fillText(subtitle, 16, 148);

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

  const bg = ctx.createLinearGradient(0, 0, 0, 224);
  bg.addColorStop(0, rubyMode ? "#ffe4ea" : "#d4f8ff");
  bg.addColorStop(1, rubyMode ? "#ffc4d2" : "#8ce8ff");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 224);

  ctx.fillStyle = "rgba(0, 42, 82, 0.08)";
  for (let y = 0; y < 224; y += 4) ctx.fillRect(0, y, 256, 2);

  ctx.strokeStyle = rubyMode ? "#8e041d" : "#00478f";
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 10, 236, 204);

  ctx.fillStyle = rubyMode ? "#85041b" : "#003570";
  ctx.textAlign = "center";
  ctx.font = "italic 900 34px Arial, sans-serif";
  ctx.fillText("MBF 2002", 128, 86);

  ctx.font = "bold 18px 'Courier New', monospace";
  ctx.fillText("✦ SERVIÇOS ✦", 128, 130);
  ctx.font = "bold 15px 'Courier New', monospace";
  ctx.fillText("APERTE START", 128, 170);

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

  ctx.fillStyle = rubyMode ? "#ff9fb5" : "#6ceeff";
  ctx.fillRect(0, 0, 256, 192);

  ctx.fillStyle = "#032640";
  for (let i = 0; i < 4; i++) ctx.fillRect(14 + i * 9, 34 - i * 6, 6, 8 + i * 6);
  ctx.strokeStyle = "#032640";
  ctx.lineWidth = 3;
  ctx.strokeRect(204, 16, 34, 18);
  ctx.fillRect(209, 21, 22, 8);
  ctx.fillRect(238, 21, 4, 8);

  ctx.textAlign = "center";
  ctx.font = "bold 24px 'Courier New', monospace";
  ctx.fillText(ringing ? "CHAMANDO..." : "MBF-2002", 128, 92);
  ctx.font = "bold 18px 'Courier New', monospace";
  ctx.fillText(ringing ? "CONVERSAR 15M" : "CONTATO ✦", 128, 130);
  ctx.font = "bold 14px 'Courier New', monospace";
  ctx.fillText("MENU        OK", 128, 174);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Textura mini-OLED frontal para o CD Deck. */
function makeCdOledTexture(playing: boolean, turbo: boolean, rubyMode: boolean): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = rubyMode ? "#26060f" : "#041a36";
  ctx.fillRect(0, 0, 256, 64);

  ctx.strokeStyle = turbo ? "#ff68eb" : rubyMode ? "#ff4c6e" : "#3ce2ff";
  ctx.lineWidth = 3;
  ctx.strokeRect(3, 3, 250, 58);

  ctx.fillStyle = turbo ? "#ff8af2" : rubyMode ? "#ff88a0" : "#70f0ff";
  ctx.font = "bold 24px 'Courier New', monospace";
  ctx.textAlign = "center";
  ctx.fillText(turbo ? "★ TURBO 5X ★" : playing ? "► TRK 01 MIX" : "❚❚ MBF DISC", 128, 41);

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

  ctx.fillStyle = "rgba(0, 24, 56, 0.12)";
  ctx.fillRect(0, 0, 256, 40);

  ctx.fillStyle = "#031026";
  ctx.textAlign = "center";
  ctx.font = "900 38px 'Courier New', monospace";
  ctx.fillText(line1, 128, 122);
  ctx.font = "900 31px 'Courier New', monospace";
  ctx.fillText(line2, 128, 178);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ============================================================================
   0. CENÁRIO CYBERSPACE Y2K: SKY DOME SHADER + GRADE RADIAL + ANEL CROMADO
   ============================================================================ */

export function Y2KStudioBackdrop({
  rubyMode,
  turbo,
  reducedMotion
}: {
  rubyMode: boolean;
  turbo: boolean;
  reducedMotion: boolean;
}) {
  const haloRef = useRef<THREE.Group>(null);

  const skyMat = useMemo(() => {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color(rubyMode ? "#d86b86" : "#4da6ff") },
        uMid: { value: new THREE.Color(rubyMode ? "#ffd9e4" : "#d8f0ff") },
        uHorizon: { value: new THREE.Color(rubyMode ? "#fff2f6" : "#f2faff") },
        uBottom: { value: new THREE.Color(rubyMode ? "#f3b4c5" : "#8bc8ff") }
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uHorizon;
        uniform vec3 uBottom;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = dir.y;
          vec3 col = mix(uBottom, uHorizon, smoothstep(-0.35, 0.04, h));
          col = mix(col, uMid, smoothstep(0.04, 0.26, h));
          col = mix(col, uTop, smoothstep(0.24, 0.72, h));
          // Suave brilho radial atrás da mesa para recortar o monitor
          float backGlow = pow(max(0.0, dot(dir, normalize(vec3(0.0, 0.14, -1.0)))), 5.0);
          col += vec3(0.16, 0.20, 0.24) * backGlow;
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
  }, [rubyMode]);

  const floorGridMat = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uLine: { value: new THREE.Color(rubyMode ? "#d94668" : "#1c88f5") },
        uGlow: { value: new THREE.Color(rubyMode ? "#ff98b0" : "#6edaff") }
      },
      vertexShader: /* glsl */ `
        varying vec3 vPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uLine;
        uniform vec3 uGlow;
        varying vec3 vPos;
        void main() {
          vec2 coord = vPos.xz * 0.9;
          vec2 grid = abs(fract(coord - 0.5) - 0.5) / fwidth(coord);
          float line = 1.0 - min(min(grid.x, grid.y), 1.0);
          float dist = length(vPos.xz);
          float fade = smoothstep(20.0, 2.5, dist);
          float centerRing = smoothstep(0.28, 0.0, abs(dist - 4.8)) * 0.35;
          float alpha = (line * 0.34 + centerRing) * fade;
          vec3 col = mix(uLine, uGlow, centerRing * 2.0);
          gl_FragColor = vec4(col, alpha);
        }
      `
    });
  }, [rubyMode]);

  useEffect(() => {
    return () => {
      skyMat.dispose();
      floorGridMat.dispose();
    };
  }, [skyMat, floorGridMat]);

  useFrame(({ clock }) => {
    if (!haloRef.current || reducedMotion) return;
    const t = clock.elapsedTime * (turbo ? 1.8 : 0.45);
    haloRef.current.rotation.z = t * 0.45;
    haloRef.current.rotation.y = Math.sin(t * 0.6) * 0.16;
  });

  return (
    <group>
      {/* Sky dome gradiente luminoso Y2K */}
      <mesh material={skyMat} raycast={() => null}>
        <sphereGeometry args={[38, 32, 20]} />
      </mesh>

      {/* Grade perspectiva com fade radial suave no piso */}
      <mesh position={[0, -2.14, 0]} rotation={[-Math.PI / 2, 0, 0]} material={floorGridMat} raycast={() => null}>
        <planeGeometry args={[46, 46]} />
      </mesh>

      {/* Halo orbital cromado flutuante ao fundo (assinatura espacial Y2K 2002) */}
      <group ref={haloRef} position={[0, 1.38, -3.95]} rotation={[0.42, 0, -0.22]} raycast={() => null}>
        <mesh>
          <torusGeometry args={[3.25, 0.022, 16, 108]} />
          <meshStandardMaterial
            color={rubyMode ? "#ffe4ec" : "#eef7ff"}
            metalness={0.94}
            roughness={0.09}
          />
        </mesh>
        <mesh rotation={[0.52, 0.25, 0]}>
          <torusGeometry args={[2.68, 0.012, 12, 92]} />
          <meshStandardMaterial
            color={rubyMode ? "#ff7a98" : "#64d8ff"}
            metalness={0.88}
            roughness={0.14}
            emissive={rubyMode ? "#c81234" : "#0078ff"}
            emissiveIntensity={0.32}
          />
        </mesh>
        {/* Esferas cromadas orbitais */}
        <mesh position={[3.25, 0, 0]}>
          <sphereGeometry args={[0.09, 18, 18]} />
          <meshStandardMaterial color="#ffffff" metalness={0.96} roughness={0.06} />
        </mesh>
        <mesh position={[-3.25, 0, 0]}>
          <sphereGeometry args={[0.072, 18, 18]} />
          <meshStandardMaterial color={rubyMode ? "#ff5c7c" : "#3ce2ff"} metalness={0.85} roughness={0.1} />
        </mesh>
      </group>
    </group>
  );
}

/* ============================================================================
   1. MESA TRANSLÚCIDA Y2K + CABOS AQUA ARQUEADOS + MOUSEPAD GEL
   ============================================================================ */

export function Y2KDesk({ rubyMode }: { rubyMode: boolean }) {
  const gridTex = useMemo(() => makeDeskGridTexture(rubyMode), [rubyMode]);
  useEffect(() => () => gridTex.dispose(), [gridTex]);

  const cableGeos = useMemo(() => {
    const curves = [
      // Cabos altos arqueados subindo por trás do setup (energia espacial Y2K)
      [
        [-0.22, 0.55, -0.98],
        [-0.48, 1.35, -1.65],
        [-0.95, 2.35, -2.35],
        [-1.35, 3.8, -2.7]
      ],
      [
        [0.12, 0.5, -1.0],
        [0.35, 1.25, -1.7],
        [0.82, 2.25, -2.4],
        [1.18, 3.85, -2.75]
      ],
      [
        [1.76, 0.65, -0.96],
        [1.82, 1.45, -1.65],
        [2.05, 2.45, -2.25],
        [2.35, 3.9, -2.6]
      ],
      // Cabos descendo suavemente sob a mesa
      [
        [-0.1, 0.25, -1.04],
        [-0.28, 0.04, -1.36],
        [-0.58, -0.45, -1.68],
        [-0.88, -1.65, -1.92]
      ],
      [
        [1.85, 0.32, -1.02],
        [1.68, 0.08, -1.36],
        [1.48, -0.48, -1.68],
        [1.32, -1.65, -1.95]
      ],
      [
        [-1.82, 0.06, 0.12],
        [-1.88, 0.04, -0.62],
        [-1.76, 0.04, -1.32],
        [-1.68, -0.92, -1.74]
      ]
    ];
    return curves.map((pts, idx) => {
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
      return new THREE.TubeGeometry(curve, 40, idx < 3 ? 0.022 : 0.026, 10, false);
    });
  }, []);

  useEffect(() => () => cableGeos.forEach((g) => g.dispose()), [cableGeos]);

  const accent = rubyMode ? "#e81c42" : "#0098ff";
  const padColor = rubyMode ? "#ff4d72" : "#1bb5ff";

  return (
    <group>
      {/* Tampo principal de vidro temperado fosco azul gelo (topo em y = 0) */}
      <mesh position={[0, -0.055, 0.18]} receiveShadow>
        <boxGeometry args={[6.42, 0.11, 3.38]} />
        <meshPhysicalMaterial
          map={gridTex}
          color={rubyMode ? "#ffeef3" : "#e2f5ff"}
          roughness={0.14}
          metalness={0.08}
          clearcoat={1}
          clearcoatRoughness={0.08}
          transparent
          opacity={0.94}
        />
      </mesh>

      {/* Moldura perimetral cromada espelhada */}
      <mesh position={[0, -0.062, 1.885]}>
        <boxGeometry args={[6.52, 0.105, 0.058]} />
        <meshStandardMaterial color="#edf4fc" metalness={0.95} roughness={0.1} />
      </mesh>
      <mesh position={[0, -0.062, -1.525]}>
        <boxGeometry args={[6.52, 0.105, 0.058]} />
        <meshStandardMaterial color="#dce9f6" metalness={0.94} roughness={0.12} />
      </mesh>
      <mesh position={[-3.235, -0.062, 0.18]}>
        <boxGeometry args={[0.058, 0.105, 3.42]} />
        <meshStandardMaterial color="#edf4fc" metalness={0.95} roughness={0.1} />
      </mesh>
      <mesh position={[3.235, -0.062, 0.18]}>
        <boxGeometry args={[0.058, 0.105, 3.42]} />
        <meshStandardMaterial color="#edf4fc" metalness={0.95} roughness={0.1} />
      </mesh>

      {/* Cantoneiras cromadas arredondadas nos 4 cantos */}
      {[
        [-3.24, -0.06, 1.89],
        [3.24, -0.06, 1.89],
        [-3.24, -0.06, -1.53],
        [3.24, -0.06, -1.53]
      ].map((pos, idx) => (
        <mesh key={idx} position={pos as [number, number, number]}>
          <cylinderGeometry args={[0.065, 0.065, 0.125, 18]} />
          <meshStandardMaterial color="#ffffff" metalness={0.98} roughness={0.08} />
        </mesh>
      ))}

      {/* Filete acrílico luminoso frontal estilo hardware 2002 */}
      <mesh position={[0, -0.062, 1.92]}>
        <boxGeometry args={[6.05, 0.022, 0.012]} />
        <meshBasicMaterial color={accent} />
      </mesh>

      {/* Mousepad translúcido gel aqua à direita do teclado */}
      <mesh position={[1.05, 0.008, 1.08]} receiveShadow>
        <boxGeometry args={[0.88, 0.016, 0.78]} />
        <meshPhysicalMaterial
          color={padColor}
          roughness={0.16}
          metalness={0.06}
          clearcoat={1}
          transparent
          opacity={0.64}
        />
      </mesh>
      {/* Apoio de pulso gel translúcido */}
      <mesh position={[1.05, 0.026, 1.4]} rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.034, 0.56, 8, 16]} />
        <meshPhysicalMaterial
          color={rubyMode ? "#ff7a96" : "#58d8ff"}
          roughness={0.1}
          clearcoat={1}
          transparent
          opacity={0.82}
        />
      </mesh>

      {/* Pés tubulares cromados + travessa estrutural */}
      {[
        [-2.86, -1.12, 1.56],
        [2.86, -1.12, 1.56],
        [-2.86, -1.12, -1.2],
        [2.86, -1.12, -1.2]
      ].map((pos, idx) => (
        <mesh key={idx} position={pos as [number, number, number]}>
          <cylinderGeometry args={[0.068, 0.054, 2.12, 20]} />
          <meshStandardMaterial color="#e6f0fb" metalness={0.95} roughness={0.1} />
        </mesh>
      ))}
      <mesh position={[0, -1.35, -1.2]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.032, 0.032, 5.7, 14]} />
        <meshStandardMaterial color="#dce8f5" metalness={0.94} roughness={0.12} />
      </mesh>

      {/* Cabos translúcidos azul Bondi e prata arqueados */}
      {cableGeos.map((geo, i) => (
        <mesh key={i} geometry={geo} raycast={() => null}>
          <meshPhysicalMaterial
            color={i % 2 === 0 ? accent : rubyMode ? "#e87894" : "#5ec4ff"}
            roughness={0.16}
            metalness={0.22}
            clearcoat={0.95}
            transparent
            opacity={0.84}
          />
        </mesh>
      ))}
    </group>
  );
}

/* ============================================================================
   2. LAVA LAMP CROMADA E TRANSLÚCIDA PROCEDURAL (CLIQUE TROCA A PALETA)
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
      { x: 0.02, z: 0.01, r: 0.095, speed: 0.55, phase: 0.0, amp: 0.28 },
      { x: -0.048, z: 0.03, r: 0.078, speed: 0.74, phase: 1.4, amp: 0.3 },
      { x: 0.042, z: -0.038, r: 0.072, speed: 0.62, phase: 2.8, amp: 0.27 },
      { x: -0.022, z: -0.028, r: 0.084, speed: 0.48, phase: 4.1, amp: 0.31 },
      { x: 0.032, z: 0.04, r: 0.062, speed: 0.9, phase: 5.2, amp: 0.26 },
      { x: -0.03, z: 0.012, r: 0.068, speed: 0.68, phase: 2.1, amp: 0.24 },
      { x: 0.0, z: -0.01, r: 0.11, speed: 0.36, phase: 0.7, amp: 0.1 }
    ],
    []
  );

  useFrame(({ clock }, delta) => {
    if (groupRef.current) {
      const targetScale = hovered && !reducedMotion ? 1.06 : 1;
      const s = THREE.MathUtils.damp(groupRef.current.scale.x, targetScale, 8, delta);
      groupRef.current.scale.setScalar(s);
    }
    if (reducedMotion) return;
    const t = clock.elapsedTime * (hovered ? 2.1 : 1.05);
    blobs.forEach((b, i) => {
      const m = blobRefs.current[i];
      if (!m) return;
      const baseY = i === 6 ? 0.46 : 0.72;
      const y = baseY + Math.sin(t * b.speed + b.phase) * b.amp;
      m.position.set(
        b.x + Math.cos(t * 0.42 + b.phase) * 0.03,
        y,
        b.z + Math.sin(t * 0.38 + b.phase) * 0.03
      );
      const squash = 1 + Math.sin(t * b.speed * 2 + b.phase) * 0.18;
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
      {/* Base cromada espelhada */}
      <mesh position={[0, 0.13, 0]}>
        <cylinderGeometry args={[0.135, 0.24, 0.26, 32]} />
        <meshStandardMaterial color="#f2f7ff" metalness={0.97} roughness={0.07} />
      </mesh>
      <mesh position={[0, 0.29, 0]}>
        <cylinderGeometry args={[0.18, 0.135, 0.09, 32]} />
        <meshStandardMaterial color="#dceaf8" metalness={0.95} roughness={0.09} />
      </mesh>
      {/* Anel luminoso na gola */}
      <mesh position={[0, 0.34, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.172, 0.012, 10, 32]} />
        <meshBasicMaterial color={pal.waxB} />
      </mesh>

      {/* Poça luminosa na base */}
      <mesh position={[0, 0.35, 0]}>
        <cylinderGeometry args={[0.155, 0.155, 0.045, 24]} />
        <meshBasicMaterial color={pal.waxB} />
      </mesh>

      {/* Bolhas de cera saturadas luminosas internas */}
      {blobs.map((b, i) => (
        <mesh
          key={i}
          ref={(el) => {
            blobRefs.current[i] = el;
          }}
          position={[b.x, 0.52 + i * 0.08, b.z]}
        >
          <sphereGeometry args={[b.r, 22, 22]} />
          <meshPhysicalMaterial
            color={i % 2 === 0 ? pal.waxA : pal.waxB}
            emissive={i % 2 === 0 ? pal.waxA : pal.waxB}
            emissiveIntensity={hovered ? 1.05 : 0.62}
            roughness={0.14}
            clearcoat={1}
          />
        </mesh>
      ))}

      {/* Garrafa de vidro translúcido brilhante */}
      <mesh position={[0, 0.77, 0]}>
        <cylinderGeometry args={[0.125, 0.215, 0.88, 32, 1, false]} />
        <meshPhysicalMaterial
          color={pal.glass}
          roughness={0.04}
          metalness={0.06}
          clearcoat={1}
          clearcoatRoughness={0.04}
          transparent
          opacity={0.3}
          depthWrite={false}
        />
      </mesh>

      {/* Tampa cônica espelhada */}
      <mesh position={[0, 1.29, 0]}>
        <cylinderGeometry args={[0.072, 0.128, 0.2, 32]} />
        <meshStandardMaterial color="#f5f9ff" metalness={0.98} roughness={0.06} />
      </mesh>

      {/* Luz local vibrante que tinge o vidro da mesa */}
      <pointLight position={[0, 0.72, 0.14]} color={pal.glow} intensity={hovered ? 3.2 : 2.1} distance={4.2} />
    </group>
  );
}

/* ============================================================================
   3. CD-ROM HOLOGRÁFICO GIRATÓRIO + DECK DISCMAN 2002 (EASTER EGG 5 CLIQUES)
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
  const lidRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const barsRef = useRef<(THREE.Mesh | null)[]>([]);

  const cdTex = useMemo(() => makeCdTexture(rubyMode), [rubyMode]);
  const oledTex = useMemo(() => makeCdOledTexture(playing, turbo, rubyMode), [playing, turbo, rubyMode]);
  useEffect(() => () => cdTex.dispose(), [cdTex]);
  useEffect(() => () => oledTex.dispose(), [oledTex]);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    if (discRef.current) {
      if (!reducedMotion) {
        const speed = turbo ? 8.2 : playing ? 3.1 : hovered ? 1.3 : 0.35;
        discRef.current.rotation.y -= delta * speed;
      }
      const targetY = turbo && !reducedMotion ? 0.38 + Math.sin(t * 3.8) * 0.045 : hovered && !reducedMotion ? 0.135 : 0.1;
      discRef.current.position.y = THREE.MathUtils.damp(discRef.current.position.y, targetY, 8, delta);
      const targetTilt = turbo && !reducedMotion ? 0.22 : 0;
      discRef.current.rotation.x = THREE.MathUtils.damp(discRef.current.rotation.x, targetTilt, 6, delta);
    }
    if (lidRef.current) {
      const targetLid = turbo ? -1.02 : playing || hovered ? -0.52 : -0.18;
      lidRef.current.rotation.x = THREE.MathUtils.damp(lidRef.current.rotation.x, reducedMotion ? -0.35 : targetLid, 6, delta);
    }
    if (ringRef.current && turbo && !reducedMotion) {
      ringRef.current.rotation.z = t * 2.1;
      ringRef.current.rotation.x = Math.PI / 2 + Math.sin(t * 2.2) * 0.2;
    }
    barsRef.current.forEach((bar, i) => {
      if (!bar) return;
      const targetH = reducedMotion
        ? playing
          ? 0.7
          : 0.22
        : playing
          ? 0.28 + Math.abs(Math.sin(t * (turbo ? 13 : 6.8) + i * 0.85)) * 1.25
          : 0.18;
      bar.scale.y = THREE.MathUtils.damp(bar.scale.y, targetH, 12, delta);
    });
  });

  const ledColor = turbo ? "#ff5ce6" : rubyMode ? "#ff2a50" : "#00d8ff";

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
      {/* Corpo inferior translúcido Bondi Blue */}
      <mesh position={[0, 0.045, 0]}>
        <cylinderGeometry args={[0.54, 0.58, 0.09, 40]} />
        <meshPhysicalMaterial
          color={rubyMode ? "#ff6886" : "#22a8ff"}
          roughness={0.14}
          metalness={0.12}
          clearcoat={1}
          transparent
          opacity={0.78}
        />
      </mesh>

      {/* Bandeja metálica interna */}
      <mesh position={[0, 0.091, 0]}>
        <cylinderGeometry args={[0.47, 0.47, 0.008, 36]} />
        <meshStandardMaterial color="#183254" metalness={0.65} roughness={0.32} />
      </mesh>

      {/* Aro cromado espelhado superior */}
      <mesh position={[0, 0.092, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.5, 0.02, 14, 52]} />
        <meshStandardMaterial color="#f5f9ff" metalness={0.97} roughness={0.07} />
      </mesh>

      {/* Eixo central cromado */}
      <mesh position={[0, 0.108, 0]}>
        <cylinderGeometry args={[0.055, 0.07, 0.08, 20]} />
        <meshStandardMaterial color="#ffffff" metalness={0.98} roughness={0.06} />
      </mesh>

      {/* Disco CD holográfico giratório */}
      <group ref={discRef} position={[0, 0.1, 0]}>
        <mesh>
          <cylinderGeometry args={[0.44, 0.44, 0.014, 52]} />
          <meshPhysicalMaterial
            map={cdTex}
            metalness={0.86}
            roughness={0.12}
            clearcoat={1}
            clearcoatRoughness={0.06}
            iridescence={1}
            iridescenceIOR={1.48}
          />
        </mesh>
        {turbo ? (
          <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.55, 0.016, 12, 52]} />
            <meshBasicMaterial color="#68f4ff" />
          </mesh>
        ) : null}
      </group>

      {/* Tampa articulada translúcida fumê-aqua estilo Discman 2002 */}
      <group ref={lidRef} position={[0, 0.095, -0.5]}>
        <mesh position={[0, 0.018, 0.5]}>
          <cylinderGeometry args={[0.48, 0.5, 0.022, 36]} />
          <meshPhysicalMaterial
            color={rubyMode ? "#ffc4d4" : "#8ce2ff"}
            roughness={0.08}
            metalness={0.1}
            clearcoat={1}
            transparent
            opacity={0.28}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0, 0.022, 0.5]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.49, 0.01, 10, 44]} />
          <meshStandardMaterial color="#f0f7ff" metalness={0.95} roughness={0.1} />
        </mesh>
      </group>

      {/* Painel frontal OLED + equalizador LED */}
      <mesh position={[0, 0.052, 0.555]} rotation={[-0.22, 0, 0]}>
        <boxGeometry args={[0.38, 0.082, 0.036]} />
        <meshStandardMaterial color="#dce9f6" metalness={0.9} roughness={0.15} />
      </mesh>
      <mesh position={[0, 0.056, 0.576]} rotation={[-0.22, 0, 0]}>
        <planeGeometry args={[0.32, 0.062]} />
        <meshBasicMaterial map={oledTex} />
      </mesh>

      {/* Mini equalizador LED lateral */}
      <group position={[0.34, 0.048, 0.45]} rotation={[0, 0.56, 0]}>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh
            key={i}
            ref={(el) => {
              barsRef.current[i] = el;
            }}
            position={[(i - 2) * 0.044, 0.03, 0]}
          >
            <boxGeometry args={[0.026, 0.085, 0.022]} />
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
        {/* Suporte acrílico translúcido */}
        <mesh position={[0, 0.025, 0.02]}>
          <boxGeometry args={[0.38, 0.03, 0.28]} />
          <meshPhysicalMaterial color="#d8f2ff" roughness={0.08} clearcoat={1} transparent opacity={0.55} />
        </mesh>

        <group position={[0, 0.36, 0]} rotation={[-0.28, 0, 0]}>
          {/* Placa PCB interna + trilhas douradas + chip + pilhas visíveis pelo acrílico */}
          <mesh position={[0, -0.02, -0.015]}>
            <boxGeometry args={[0.37, 0.59, 0.024]} />
            <meshStandardMaterial color="#094b63" roughness={0.42} metalness={0.35} />
          </mesh>
          <mesh position={[-0.07, -0.1, 0.004]}>
            <boxGeometry args={[0.11, 0.11, 0.015]} />
            <meshStandardMaterial color="#182234" roughness={0.28} metalness={0.55} />
          </mesh>
          <mesh position={[0.08, -0.16, 0.004]}>
            <boxGeometry args={[0.1, 0.045, 0.01]} />
            <meshStandardMaterial color="#f5c95c" roughness={0.2} metalness={0.85} />
          </mesh>

          {/* Carcaça Atomic Ice Blue translúcida */}
          <mesh>
            <boxGeometry args={[0.45, 0.69, 0.125]} />
            <meshPhysicalMaterial
              color={rubyMode ? "#ff3860" : "#0e9dff"}
              roughness={0.12}
              metalness={0.08}
              clearcoat={1}
              transparent
              opacity={0.58}
            />
          </mesh>

          {/* Moldura metálica escura da tela */}
          <mesh position={[0, 0.145, 0.064]}>
            <boxGeometry args={[0.38, 0.29, 0.014]} />
            <meshStandardMaterial color="#182438" roughness={0.24} metalness={0.52} />
          </mesh>

          {/* Tela LCD retroiluminada */}
          <mesh position={[0, 0.145, 0.074]}>
            <planeGeometry args={[0.3, 0.235]} />
            <meshBasicMaterial map={lcdTex} />
          </mesh>

          {/* LED Power vermelho */}
          <mesh position={[-0.158, 0.175, 0.074]}>
            <sphereGeometry args={[0.013, 10, 10]} />
            <meshBasicMaterial color="#ff2442" />
          </mesh>

          {/* Direcional D-Pad */}
          <mesh position={[-0.115, -0.12, 0.07]}>
            <boxGeometry args={[0.115, 0.038, 0.026]} />
            <meshStandardMaterial color="#1a263a" roughness={0.32} metalness={0.3} />
          </mesh>
          <mesh position={[-0.115, -0.12, 0.07]}>
            <boxGeometry args={[0.038, 0.115, 0.026]} />
            <meshStandardMaterial color="#1a263a" roughness={0.32} metalness={0.3} />
          </mesh>

          {/* Botões A e B candy gloss */}
          <mesh position={[0.125, -0.088, 0.07]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.034, 0.034, 0.026, 18]} />
            <meshPhysicalMaterial color={rubyMode ? "#ffffff" : "#ff45b5"} roughness={0.16} clearcoat={1} />
          </mesh>
          <mesh position={[0.052, -0.142, 0.07]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.034, 0.034, 0.026, 18]} />
            <meshPhysicalMaterial color={rubyMode ? "#ffc4d2" : "#3ceeff"} roughness={0.16} clearcoat={1} />
          </mesh>

          {/* Start / Select */}
          <mesh position={[-0.04, -0.255, 0.068]} rotation={[0, 0, 0.35]}>
            <capsuleGeometry args={[0.012, 0.045, 4, 8]} />
            <meshStandardMaterial color="#2a3952" roughness={0.5} />
          </mesh>
          <mesh position={[0.04, -0.255, 0.068]} rotation={[0, 0, 0.35]}>
            <capsuleGeometry args={[0.012, 0.045, 4, 8]} />
            <meshStandardMaterial color="#2a3952" roughness={0.5} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/* ============================================================================
   5. CELULAR NOKIA 2002 CROMADO/ICE + CHARM Y2K — CONTATO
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
  const charmStarGeo = useMemo(() => createFourPointStarGeometry(0.065, 0.022, 0.018), []);
  useEffect(() => () => lcdTex.dispose(), [lcdTex]);
  useEffect(() => () => charmStarGeo.dispose(), [charmStarGeo]);

  useFrame(({ clock }, delta) => {
    if (!ref.current) return;
    const now = performance.now();
    if (ringing && now > ringUntil.current) setRinging(false);
    const vib = ringing && !reducedMotion ? Math.sin(clock.elapsedTime * 55) * 0.025 : 0;
    ref.current.position.x = vib;
    const targetY = hovered && !reducedMotion ? 0.048 : 0;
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
        <group position={[0, 0.064, 0]} rotation={[-Math.PI / 2 + 0.16, 0, 0]}>
          {/* Corpo principal cromo-azul 2002 */}
          <mesh>
            <boxGeometry args={[0.29, 0.62, 0.098]} />
            <meshPhysicalMaterial
              color={rubyMode ? "#b50e30" : "#0b58bf"}
              roughness={0.18}
              metalness={0.58}
              clearcoat={1}
            />
          </mesh>
          {/* Faceplate prateado espelhado */}
          <mesh position={[0, 0, 0.05]}>
            <boxGeometry args={[0.252, 0.565, 0.016]} />
            <meshStandardMaterial color="#f4f9ff" metalness={0.94} roughness={0.1} />
          </mesh>
          {/* Grade do alto-falante superior */}
          <mesh position={[0, 0.235, 0.06]}>
            <boxGeometry args={[0.08, 0.016, 0.008]} />
            <meshStandardMaterial color="#2a4364" metalness={0.8} roughness={0.25} />
          </mesh>
          {/* Visor LCD ciano iluminado */}
          <mesh position={[0, 0.118, 0.06]}>
            <planeGeometry args={[0.195, 0.15]} />
            <meshBasicMaterial map={lcdTex} />
          </mesh>
          {/* Botão central navi azul gel */}
          <mesh position={[0, 0.01, 0.062]}>
            <boxGeometry args={[0.11, 0.044, 0.018]} />
            <meshPhysicalMaterial color={rubyMode ? "#ff4064" : "#18b8ff"} roughness={0.12} clearcoat={1} />
          </mesh>
          {/* Teclado 3x4 translúcido retroiluminado */}
          {[0, 1, 2, 3].map((row) =>
            [-1, 0, 1].map((col) => (
              <mesh key={`${row}-${col}`} position={[col * 0.068, -0.06 - row * 0.055, 0.061]}>
                <boxGeometry args={[0.048, 0.032, 0.014]} />
                <meshStandardMaterial
                  color="#d8f0ff"
                  emissive={rubyMode ? "#ff4c6e" : "#28beff"}
                  emissiveIntensity={ringing || hovered ? 0.85 : 0.35}
                  roughness={0.2}
                />
              </mesh>
            ))
          )}
        </group>

        {/* Charm Y2K prateado com miçangas e estrelinha ao lado do celular */}
        <group position={[-0.22, 0.025, 0.18]}>
          <mesh position={[0.04, 0.01, -0.03]}>
            <sphereGeometry args={[0.022, 12, 12]} />
            <meshStandardMaterial color="#ffffff" metalness={0.96} roughness={0.08} />
          </mesh>
          <mesh position={[0.0, 0.012, 0.015]}>
            <sphereGeometry args={[0.024, 12, 12]} />
            <meshPhysicalMaterial color={rubyMode ? "#ff4d72" : "#3ce2ff"} roughness={0.1} clearcoat={1} />
          </mesh>
          <mesh geometry={charmStarGeo} position={[-0.06, 0.018, 0.065]} rotation={[Math.PI / 2, 0, 0.35]}>
            <meshStandardMaterial color="#f4faff" metalness={0.98} roughness={0.06} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/* ============================================================================
   6. POST-ITS COLADOS NA MOLDURA DO CRT (ALINHADOS AO ÂNGULO REAL DO GATO-CRT)
   ============================================================================ */

export function PostItNotes({
  screenY = 1.24,
  screenZ = 0.85,
  onClickHint
}: {
  screenY?: number;
  screenZ?: number;
  onClickHint?: (msg: string) => void;
}) {
  const texA = useMemo(() => makePostItTexture("DICA:", "CD 5x ♪", "#ffef68"), []);
  const texB = useMemo(() => makePostItTexture("KONAMI", "↑↑↓↓←→BA", "#78ebff"), []);
  useEffect(() => {
    return () => {
      texA.dispose();
      texB.dispose();
    };
  }, [texA, texB]);

  return (
    <group>
      <mesh
        position={[-0.84, screenY + 0.36, screenZ + 0.085]}
        rotation={[-0.095, 0.14, 0.11]}
        onClick={(e) => {
          e.stopPropagation();
          y2kSound.playClick(1.15);
          onClickHint?.("Dica: clique 5x no CD Mix para ativar o modo Turbo Holográfico");
        }}
      >
        <planeGeometry args={[0.26, 0.26]} />
        <meshStandardMaterial map={texA} roughness={0.94} metalness={0} side={THREE.DoubleSide} />
      </mesh>
      <mesh
        position={[0.84, screenY - 0.28, screenZ + 0.115]}
        rotation={[-0.095, -0.14, -0.09]}
        onClick={(e) => {
          e.stopPropagation();
          y2kSound.playClick(1.15);
          onClickHint?.("Dica: digite ↑↑↓↓←→←→BA no teclado para liberar o modo MBF Rubi");
        }}
      >
        <planeGeometry args={[0.26, 0.26]} />
        <meshStandardMaterial map={texB} roughness={0.94} metalness={0} side={THREE.DoubleSide} />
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
    color: "#1298ff",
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
    color: "#18d8ff",
    windowId: "sobre",
    homePos: [-1.42, 0.03, -0.06],
    homeRotY: -0.35,
    radius: 0.25,
    halfHeight: 0.022
  },
  {
    id: "floppy-contato",
    kind: "floppy",
    label: "CONTATO",
    subtitle: "CAL15M.COM",
    color: "#6b7eff",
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
    color: "#18b4ff",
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
  const accent = rubyMode ? "#d81234" : color;
  const labelTex = useMemo(() => makeFloppyLabelTexture(title, subtitle, accent), [title, subtitle, accent]);
  useEffect(() => () => labelTex.dispose(), [labelTex]);

  return (
    <group>
      <mesh>
        <boxGeometry args={[0.42, 0.036, 0.44]} />
        <meshPhysicalMaterial
          color={accent}
          roughness={0.14}
          metalness={0.12}
          clearcoat={1}
          transparent
          opacity={0.82}
          emissive={hovered ? accent : "#000000"}
          emissiveIntensity={hovered ? 0.4 : 0}
        />
      </mesh>
      {/* Trava metálica deslizante cromada espelhada */}
      <mesh position={[0.02, 0.02, -0.13]}>
        <boxGeometry args={[0.24, 0.012, 0.16]} />
        <meshStandardMaterial color="#f5faff" metalness={0.98} roughness={0.08} />
      </mesh>
      <mesh position={[0.07, 0.027, -0.13]}>
        <boxGeometry args={[0.055, 0.004, 0.11]} />
        <meshStandardMaterial color="#142640" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.02, 0.085]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.32, 0.23]} />
        <meshStandardMaterial map={labelTex} roughness={0.45} />
      </mesh>
    </group>
  );
}

function ImacMouseMesh({ rubyMode, hovered }: { rubyMode: boolean; hovered: boolean }) {
  const tint = rubyMode ? "#ff385c" : "#12b2ff";
  return (
    <group>
      <mesh position={[0, -0.02, 0]}>
        <cylinderGeometry args={[0.175, 0.165, 0.075, 32]} />
        <meshStandardMaterial color="#f5faff" roughness={0.22} metalness={0.16} />
      </mesh>
      {/* Cúpula translúcida estilo iMac G3 */}
      <mesh position={[0, 0.018, 0]} scale={[1, 0.56, 1]}>
        <sphereGeometry args={[0.18, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
        <meshPhysicalMaterial
          color={tint}
          roughness={0.08}
          clearcoat={1}
          transparent
          opacity={0.72}
          emissive={hovered ? tint : "#000000"}
          emissiveIntensity={hovered ? 0.35 : 0}
        />
      </mesh>
      <mesh position={[0, 0.052, -0.065]}>
        <boxGeometry args={[0.14, 0.028, 0.11]} />
        <meshPhysicalMaterial color="#ffffff" roughness={0.1} clearcoat={1} transparent opacity={0.88} />
      </mesh>
      {/* LED óptico discreto sob o mouse */}
      <mesh position={[0, -0.056, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.005, 14]} />
        <meshBasicMaterial color="#ff2442" />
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
  const starGeo = useMemo(() => createFourPointStarGeometry(0.24, 0.068, 0.055), []);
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
              onHoverLabel(`${item.label} · arraste e lance`);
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
                  color={rubyMode ? "#ffe8ef" : "#f2f9ff"}
                  metalness={0.96}
                  roughness={0.07}
                  clearcoat={1}
                  emissive={isHovered ? (rubyMode ? "#ff2a50" : "#3ce2ff") : "#000000"}
                  emissiveIntensity={isHovered ? 0.5 : 0}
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
   8. ATMOSFERA Y2K: BOLHAS ESTOURÁVEIS + ESTRELAS CROMADAS CLICÁVEIS
   ============================================================================ */

export function FloatingY2KAtmosphere({
  rubyMode,
  turbo,
  reducedMotion,
  onBubblePop,
  onStarSpin
}: {
  rubyMode: boolean;
  turbo: boolean;
  reducedMotion: boolean;
  onBubblePop: (e: ThreeEvent<MouseEvent>) => void;
  onStarSpin: (e: ThreeEvent<MouseEvent>) => void;
}) {
  const starGeo = useMemo(() => createFourPointStarGeometry(0.21, 0.052, 0.04), []);
  useEffect(() => () => starGeo.dispose(), [starGeo]);

  const bubbles = useMemo(
    () => [
      { x: -2.92, y: 1.18, z: -0.88, r: 0.17, speed: 0.32, phase: 0.2 },
      { x: -2.55, y: 2.08, z: 0.25, r: 0.12, speed: 0.44, phase: 1.4 },
      { x: -1.52, y: 2.38, z: -1.12, r: 0.15, speed: 0.28, phase: 2.6 },
      { x: 1.38, y: 2.48, z: -1.0, r: 0.14, speed: 0.36, phase: 3.1 },
      { x: 2.78, y: 1.65, z: -0.5, r: 0.18, speed: 0.29, phase: 4.5 },
      { x: 2.98, y: 0.96, z: 0.65, r: 0.13, speed: 0.41, phase: 5.2 },
      { x: -3.02, y: 0.66, z: 0.85, r: 0.14, speed: 0.38, phase: 0.9 },
      { x: 0.46, y: 2.62, z: -1.45, r: 0.16, speed: 0.25, phase: 1.9 },
      { x: -0.88, y: 2.58, z: -1.35, r: 0.11, speed: 0.47, phase: 3.8 },
      { x: 2.36, y: 2.22, z: 0.22, r: 0.13, speed: 0.34, phase: 2.2 }
    ],
    []
  );

  const stars = useMemo(
    () => [
      { pos: [-2.88, 1.48, -0.82] as [number, number, number], s: 0.96, phase: 0.4 },
      { pos: [2.58, 1.92, -0.82] as [number, number, number], s: 1.12, phase: 1.7 },
      { pos: [-1.42, 2.02, -0.85] as [number, number, number], s: 0.78, phase: 2.8 },
      { pos: [1.46, 2.04, -0.72] as [number, number, number], s: 0.84, phase: 3.9 },
      { pos: [2.88, 1.32, 0.28] as [number, number, number], s: 0.76, phase: 5.4 }
    ],
    []
  );

  const bubbleRefs = useRef<(THREE.Mesh | null)[]>([]);
  const starRefs = useRef<(THREE.Mesh | null)[]>([]);
  const poppedUntil = useRef<number[]>(bubbles.map(() => 0));
  const starBoost = useRef<number[]>(stars.map(() => 0));

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const now = performance.now();
    const boost = turbo ? 1.85 : 1;

    bubbles.forEach((b, i) => {
      const m = bubbleRefs.current[i];
      if (!m) return;
      const isPopped = now < poppedUntil.current[i];
      const targetScale = isPopped ? 0.001 : 1;
      const sc = THREE.MathUtils.damp(m.scale.x, targetScale, 12, delta);
      m.scale.setScalar(sc);
      if (reducedMotion) return;
      const cycle = ((t * b.speed * boost + b.phase) % 3.2) / 3.2;
      m.position.y = 0.45 + cycle * 2.48;
      m.position.x = b.x + Math.sin(t * 0.9 + b.phase) * 0.14;
    });

    if (reducedMotion) return;
    stars.forEach((st, i) => {
      const m = starRefs.current[i];
      if (!m) return;
      starBoost.current[i] = Math.max(0, starBoost.current[i] - delta * 8);
      m.rotation.y += delta * (0.9 * boost + starBoost.current[i]);
      m.rotation.z = Math.sin(t * 0.7 + st.phase) * 0.22;
      m.position.y = st.pos[1] + Math.sin(t * 1.1 + st.phase) * 0.1;
    });
  });

  return (
    <group>
      {/* Bolhas iridescentes estouráveis */}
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
          <sphereGeometry args={[b.r, 24, 24]} />
          <meshPhysicalMaterial
            color={rubyMode ? "#ffc4d6" : "#b8eeff"}
            roughness={0.02}
            metalness={0.14}
            clearcoat={1}
            clearcoatRoughness={0.02}
            iridescence={1}
            iridescenceIOR={1.36}
            transparent
            opacity={0.48}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* Estrelas metálicas cromadas espelhadas clicáveis */}
      {stars.map((st, i) => (
        <mesh
          key={`star-${i}`}
          ref={(el) => {
            starRefs.current[i] = el;
          }}
          geometry={starGeo}
          position={st.pos}
          scale={st.s}
          onClick={(e) => {
            e.stopPropagation();
            starBoost.current[i] = 14;
            onStarSpin(e);
          }}
        >
          <meshPhysicalMaterial
            color={rubyMode ? "#fff0f4" : "#ffffff"}
            metalness={0.92}
            roughness={0.08}
            clearcoat={1}
            emissive={turbo ? (rubyMode ? "#ff2a50" : "#3ce2ff") : (rubyMode ? "#521426" : "#1c60b8")}
            emissiveIntensity={turbo ? 0.55 : 0.16}
          />
        </mesh>
      ))}
    </group>
  );
}
