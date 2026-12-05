"use client";

import { useEffect, useState } from "react";
import { y2kSound } from "@/lib/y2k-sound";
import { IconSpark } from "./Y2kIcons";

type BootScreenProps = {
  visible: boolean;
  rubyMode: boolean;
  onFinish: () => void;
};

const BIOS_LINES = [
  "MBF-BIOS v2.002 / MADE BY FELIPE (SOROCABA, SP)",
  "MOTOR 3D Y2K CHROME / WEBGL DETECTADO",
  "MEMORIA AQUA SDR: 64MB OK / DISQUETES MONTADOS",
  "PERIFERICOS: CRT OS / CD MIX / LAVA LAMP / GADGETS OK",
  "INICIANDO MBF-OS 2002..."
] as const;

export function BootScreen({ visible, rubyMode, onFinish }: BootScreenProps) {
  const [progress, setProgress] = useState(0);
  const [lineCount, setLineCount] = useState(1);

  useEffect(() => {
    if (!visible) return;
    setProgress(8);
    setLineCount(1);

    const start = performance.now();
    const duration = 1850;
    let raf = 0;

    const tick = (now: number) => {
      const pct = Math.min(1, (now - start) / duration);
      setProgress(Math.round(8 + pct * 92));
      setLineCount(Math.min(BIOS_LINES.length, 1 + Math.floor(pct * BIOS_LINES.length)));
      if (pct < 1) {
        raf = window.requestAnimationFrame(tick);
      } else {
        y2kSound.playBoot();
        window.setTimeout(onFinish, 160);
      }
    };
    raf = window.requestAnimationFrame(tick);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        y2kSound.playClick();
        onFinish();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
  }, [visible, onFinish]);

  if (!visible) return null;

  const logoSrc = rubyMode ? "/logos/mbf-vermelho-2-trim.png" : "/logos/mbf-azul-2-trim.png";

  return (
    <div
      className={`y2k-boot ${rubyMode ? "is-ruby" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label="Inicialização MBF-BIOS 2002"
      onClick={() => {
        y2kSound.playClick();
        onFinish();
      }}
    >
      <div className="y2k-boot__frame" onClick={(e) => e.stopPropagation()}>
        <div className="y2k-boot__top">
          <span className="y2k-boot__badge">
            <IconSpark size={12} />
            <span>MBF-BIOS 2002</span>
          </span>
          <button
            type="button"
            className="y2k-boot__skip"
            onClick={() => {
              y2kSound.playClick();
              onFinish();
            }}
          >
            Pular [ESC]
          </button>
        </div>

        <div className="y2k-boot__hero">
          <img src={logoSrc} alt="Made by Felipe" width={210} height={100} className="y2k-boot__logo" />
        </div>

        <div className="y2k-boot__terminal" aria-live="polite">
          {BIOS_LINES.slice(0, lineCount).map((line, i) => (
            <p key={i} className="y2k-boot__line">
              <span>&gt;</span> {line}
            </p>
          ))}
        </div>

        <div className="y2k-boot__bar-wrap" aria-label={`Carregando ${progress}%`}>
          <div className="y2k-boot__bar" style={{ width: `${progress}%` }} />
        </div>

        <div className="y2k-boot__foot">
          <span>ESC OU CLIQUE PARA PULAR</span>
          <span>{progress}%</span>
        </div>
      </div>
    </div>
  );
}
