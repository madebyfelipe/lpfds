"use client";

import { useEffect, useMemo, useState } from "react";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";

export type Palette = { background: string; ink: string; gray: string; dust: string; red: string; screen: string };

function readPalette(): Palette {
  const css = getComputedStyle(document.documentElement);
  const token = (name: string) => css.getPropertyValue(name).trim();
  return {
    background: token("--cream"), ink: token("--scene-ink"), gray: token("--scene-gray"),
    dust: token("--gray-300"), red: token("--red-ink"), screen: token("--scene-screen")
  };
}

export function usePalette() {
  const [palette, setPalette] = useState(readPalette);
  useEffect(() => {
    const sync = () => setPalette(readPalette());
    window.addEventListener("mbf-theme", sync);
    return () => window.removeEventListener("mbf-theme", sync);
  }, []);
  return palette;
}

/** A mesma textura clara em todas as telas, inclusive no tema escuro, com o logo original (Made by Felipe). */
export function useScreenTexture() {
  const logo = useTexture("/logo-black.png");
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
    // Assinatura horizontal: ocupa ~44% da largura da tela, legível mesmo nos monitores pequenos.
    const scale = Math.min(450 / img.width, 160 / img.height);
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

