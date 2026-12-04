"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { SECTIONS, sectionOf, type SectionId } from "./hub-data";
import { Still } from "./Still";

const Scene = dynamic(() => import("./Scene"), { ssr: false });

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2");
    const available = !!context;
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    return available;
  } catch { return false; }
}
class SceneBoundary extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}
export function Hub() {
  const sceneRef = useRef<HTMLDivElement>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const [hovered, setHovered] = useState<SectionId | null>(null);
  const [focused, setFocused] = useState<SectionId | null>(null);
  const [mode, setMode] = useState<"html" | "3d" | "fallback">("html");
  const [ready, setReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [playing, setPlaying] = useState(true);
  const [sound, setSound] = useState(false);
  const active = focused ?? hovered;

  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(media.matches);
    sync();
    media.addEventListener("change", sync);
    // O HTML e o fallback já estão pintados antes de carregar o WebGL.
    const start = window.setTimeout(() => setMode(hasWebGL() ? "3d" : "fallback"), 150);
    return () => { media.removeEventListener("change", sync); window.clearTimeout(start); };
  }, []);
  const onReady = useCallback(() => setReady(true), []);
  const onFail = useCallback(() => { setMode("fallback"); setReady(false); setHovered(null); }, []);
  const go = useCallback((id: SectionId) => {
    const href = sectionOf(id).href;
    if (!href) return;
    window.location.assign(href);
    document.getElementById(id)?.focus({ preventScroll: true });
  }, []);

  return (
    <section className="hub" aria-labelledby="hub-title" data-active={active ?? undefined}
      data-moving={playing && !reducedMotion ? "true" : "false"}
      onPointerMove={(event) => {
        const rect = sceneRef.current?.getBoundingClientRect();
        if (rect) pointer.current = {
          x: Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1)),
          y: Math.max(-1, Math.min(1, 1 - ((event.clientY - rect.top) / rect.height) * 2))
        };
      }}
      onPointerLeave={() => { pointer.current = { x: 0, y: 0 }; setHovered(null); }}>
      <h1 id="hub-title" className="sr-only">Made by Felipe — Design e direção de arte</h1>
      <header className="hub__top">
        <a href="/" className="hub__logo" aria-label="Made by Felipe — início">
          <img src="/home/mbf-emblem.svg" width="360" height="170" alt="Made by Felipe" />
        </a>
      </header>
      <div ref={sceneRef} className="hub__scene" data-ready={mode === "3d" && ready ? "true" : "false"}>
        <div className="hub__still" aria-hidden="true"><Still active={active} /></div>
        {mode === "3d" ? (
          <SceneBoundary onFail={onFail}>
            <Scene active={active} motion={playing && !reducedMotion} pointer={pointer}
              onHover={setHovered} onSelect={go} onReady={onReady} onFail={onFail} />
          </SceneBoundary>
        ) : null}
        <div className="hub-player" role="group" aria-label="Player visual" aria-describedby="player-description">
          {/* TODO(copy): controles visuais; não existe arquivo nem reprodução de áudio. */}
          <span id="player-description" className="sr-only">Controles visuais. Não há áudio.</span>
          <button type="button" disabled={reducedMotion} aria-pressed={playing && !reducedMotion}
            aria-label={reducedMotion ? "Animação desativada pela preferência de movimento reduzido" : playing ? "Pausar animação" : "Reproduzir animação"}
            onClick={() => setPlaying((value) => !value)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {playing && !reducedMotion ? <path d="M8 6h3v12H8zm5 0h3v12h-3z" /> : <path d="m8 5 11 7-11 7z" />}
            </svg>
          </button>
          <button type="button" aria-label={sound ? "Desativar som (controle visual, sem áudio)" : "Ativar som (controle visual, sem áudio)"}
            aria-pressed={sound} onClick={() => setSound((value) => !value)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 9h4l5-4v14l-5-4H4z" />
              {sound ? <path d="M16 8q5 4 0 8m3-11q8 7 0 14" fill="none" stroke="currentColor" strokeWidth="1.5" /> : <path d="m16 9 5 6m0-6-5 6" fill="none" stroke="currentColor" strokeWidth="1.5" />}
            </svg>
          </button>
        </div>
      </div>
      <nav className="hub__menu" aria-label="Seções do site">
        <ul>{SECTIONS.map((section) => (
          <li key={section.id}>
            {section.href ? (
              <a className="hub-item" href={section.href} aria-label={`Navegar para a seção ${section.label}`}
                data-lit={active === section.id ? "true" : undefined}
                onPointerEnter={() => setHovered(section.id)} onPointerLeave={() => setHovered(null)}
                onFocus={() => setFocused(section.id)} onBlur={() => setFocused(null)}>
                <span>{section.label}</span>
              </a>
            ) : <span className="hub-item hub-item--off" aria-disabled="true"><span>{section.label}</span></span>}
          </li>
        ))}</ul>
      </nav>
    </section>
  );
}
