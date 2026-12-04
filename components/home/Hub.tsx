"use client";

import { useEffect, useState } from "react";
import { SECTIONS, type SectionId } from "./hub-data";
import { ChromeStar, Devices, Landscape } from "./SceneArt";

export function Hub() {
  const [hovered, setHovered] = useState<SectionId | null>(null);
  const [focused, setFocused] = useState<SectionId | null>(null);
  const [selected, setSelected] = useState<SectionId>("portfolio");
  const [reducedMotion, setReducedMotion] = useState(true);
  const [playing, setPlaying] = useState(true);
  const [sound, setSound] = useState(false);
  const active = focused ?? hovered ?? selected;

  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(media.matches);
    const syncHash = () => {
      const section = SECTIONS.find((item) => item.href === window.location.hash);
      if (section) setSelected(section.id);
    };
    sync();
    syncHash();
    media.addEventListener("change", sync);
    window.addEventListener("hashchange", syncHash);
    return () => {
      media.removeEventListener("change", sync);
      window.removeEventListener("hashchange", syncHash);
    };
  }, []);

  return (
    <section className="hub" aria-labelledby="hub-title" data-active={active}
      data-moving={playing && !reducedMotion ? "true" : "false"}>
      <div className="hub__landscape" aria-hidden="true"><Landscape /></div>
      <div className="hub__grid" aria-hidden="true" />
      <header className="hub__top">
        <a href="/" className="hub__logo" aria-label="Made by Felipe - inicio">
          <img src="/logo-mbf-oval.png" width="1024" height="1024" alt="Made by Felipe" fetchPriority="high" />
        </a>
        <span className="hub__wordmark" aria-hidden="true">Made by Felipe</span>
      </header>

      <div className="hub__disc" aria-hidden="true"><span /><i /></div>
      <nav className="hub__menu" aria-label="Seções do site">
        <ul>{SECTIONS.map((section) => (
          <li key={section.id}>
            {section.href ? (
              <a className="hub-item" href={section.href}
                data-lit={active === section.id ? "true" : undefined}
                onPointerEnter={() => setHovered(section.id)} onPointerLeave={() => setHovered(null)}
                onFocus={() => setFocused(section.id)} onBlur={() => setFocused(null)}
                onClick={() => setSelected(section.id)}>
                <svg viewBox="0 0 16 18" aria-hidden="true"><path d="m2 1 13 8-13 8z" /></svg>
                <span>{section.label}</span>
              </a>
            ) : <span className="hub-item hub-item--off" aria-disabled="true"><span>{section.label}</span></span>}
          </li>
        ))}</ul>
      </nav>

      <div className="hub__copy">
        <h1 id="hub-title">Seu próximo<br />site começa<br /><span>aqui.</span></h1>
        <p>Design e desenvolvimento<br />com personalidade.</p>
        <a href="#contato" className="gel-button">Iniciar projeto
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 2 14 8-14 8z" /></svg>
        </a>
      </div>

      <div className="hub__devices" aria-hidden="true"><Devices /></div>
      <ChromeStar className="hub__star hub__star--one" />
      <ChromeStar className="hub__star hub__star--two" />
      <div className="hub-player" role="group" aria-label="Player visual" aria-describedby="player-description">
        <span id="player-description" className="sr-only">Controles visuais. Não há áudio.</span>
        <button type="button" disabled={reducedMotion} aria-pressed={playing && !reducedMotion}
          aria-label={reducedMotion ? "Animação desativada pela preferência de movimento reduzido" : playing ? "Pausar animação" : "Reproduzir animação"}
          onClick={() => setPlaying((value) => !value)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {playing && !reducedMotion ? <path d="M8 6h3v12H8zm5 0h3v12h-3z" /> : <path d="m8 5 11 7-11 7z" />}
          </svg>
        </button>
        <span className="hub-player__wave" aria-hidden="true"><i /><i /><i /><i /><i /></span>
        <button type="button" aria-label={sound ? "Desativar som (controle visual, sem áudio)" : "Ativar som (controle visual, sem áudio)"}
          aria-pressed={sound} onClick={() => setSound((value) => !value)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 9h4l5-4v14l-5-4H4z" />
            {sound ? <path d="M16 8q5 4 0 8m3-11q8 7 0 14" fill="none" stroke="currentColor" strokeWidth="1.5" /> : <path d="m16 9 5 6m0-6-5 6" fill="none" stroke="currentColor" strokeWidth="1.5" />}
          </svg>
        </button>
      </div>
    </section>
  );
}
