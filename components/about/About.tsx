"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { HubHeader } from "@/components/home/HubHeader";
import { SECTIONS, objectsOf } from "@/components/home/hub-data";
import { SceneBoundary, temWebGL } from "@/components/home/SceneBoundary";
import { ENTER_KEY, EXIT_DURATION, FADE_DURATION, magnet, RETURN_KEY, unmagnet } from "@/components/home/motion";
import { EMAIL, CAL_URL } from "@/lib/site";
import { STATIONS, dragRotation, type AboutId } from "./about-data";

const AboutScene = dynamic(() => import("./AboutScene"), { ssr: false });

export function About({ brand, avatarImage }: { brand: ReactNode; avatarImage: string | null }) {
  const [mode, setMode] = useState<"html" | "3d" | "fallback">("html");
  const [ready, setReady] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(true);
  const [open, setOpen] = useState<AboutId | null>(null);
  const [preview, setPreview] = useState<AboutId | null>(null);
  const [avatarHover, setAvatarHover] = useState(false);
  const [yaw, setYaw] = useState(0);
  const [exiting, setExiting] = useState<false | "screen" | "fade">(false);
  const anchors = useRef<Partial<Record<AboutId, HTMLLIElement>>>({});
  const stage = useRef<HTMLDivElement>(null);
  const buttons = useRef<Partial<Record<AboutId, HTMLButtonElement>>>({});
  const drag = useRef<{ id: number; x: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const enhanced = mode === "3d" && ready;
  const active = preview ?? open;
  const onFail = useCallback(() => { setMode("fallback"); setReady(false); }, []);
  const onReady = useCallback(() => setReady(true), []);
  const showPreview = useCallback((id: AboutId | null) => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    if (id) setPreview(id);
    else hoverTimer.current = setTimeout(() => setPreview(null), 180);
  }, []);

  useEffect(() => {
    const viewport = matchMedia("(max-width: 860px)");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => { setMobile(viewport.matches); setReduced(motion.matches); };
    const visibility = () => setVisible(!document.hidden);
    const restore = () => setExiting(false);
    sync(); visibility();
    viewport.addEventListener("change", sync);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pageshow", restore);
    const start = window.setTimeout(() => setMode(temWebGL() ? "3d" : "fallback"), 0);
    return () => {
      clearTimeout(start);
      if (timer.current) clearTimeout(timer.current);
      if (hoverTimer.current) clearTimeout(hoverTimer.current);
      viewport.removeEventListener("change", sync);
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pageshow", restore);
    };
  }, []);

  useEffect(() => {
    if (mode !== "3d" || ready) return;
    const timeout = setTimeout(onFail, 15000);
    return () => clearTimeout(timeout);
  }, [mode, ready, onFail]);

  // Volta coerente com a entrada: a câmera recua daqui e a home começa dentro do rack e recua também.
  function goHome(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    if (exiting) return;
    const screen = enhanced && !reduced;
    try {
      sessionStorage.setItem(ENTER_KEY, "fade");
      if (screen) sessionStorage.setItem(RETURN_KEY, "rack");
    } catch { /* sem sessionStorage a home só entra normal. */ }
    setExiting(screen ? "screen" : "fade");
    timer.current = setTimeout(() => window.location.assign("/"), screen ? EXIT_DURATION : FADE_DURATION);
  }

  const select = useCallback((id: AboutId) => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    setPreview(null);
    setOpen((current) => current === id ? null : id);
  }, []);

  return (
    <div className="about" data-scene={enhanced} data-exiting={exiting} data-reduced={reduced} data-avatar-hover={avatarHover}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setOpen(null); setPreview(null);
          if (active && event.target instanceof Element && event.target.closest(".about-panel")) buttons.current[active]?.focus();
          setPreview(null);
        }
      }}>
      <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
      <HubHeader brand={brand} onHome={goHome} />
      <nav className="hub__menu about-menu" aria-label="Design e direção de arte">
        <ul>{SECTIONS.map((section, index) => (
          <li key={section.id} style={{ "--i": index } as CSSProperties}>{section.href ? (
            <a className="hub-item" href={section.href.startsWith("#") ? `/${section.href}` : section.href}
              aria-current={section.id === "sobre" ? "page" : undefined} onPointerMove={magnet} onPointerLeave={unmagnet}>
              <span className="hub-item__word">{section.label}</span>
              <span className="hub-item__meta label">{[...new Set(objectsOf(section.id).map((item) => item.name))].join(" · ")}</span>
            </a>
          ) : (
            <span className="hub-item hub-item--off" aria-disabled="true">
              <span className="hub-item__word">{section.label}</span>
              <span className="hub-item__meta label">Em breve</span>
            </span>
          )}</li>
        ))}</ul>
      </nav>
      <main id="conteudo" tabIndex={-1} className="about-main">
        <h1 className="about-title label">Sobre Felipe</h1>
        <div className="about-stage" ref={stage}>
          {!enhanced ? <div className="about-still" aria-hidden="true">
            {avatarImage ? <img src={avatarImage} alt="" className="about-still__avatar" style={{ transform: `rotateY(${yaw}rad)` }} />
              : <span className="about-still__missing">Avatar do Felipe</span>}
            <div className="about-still__pedestal"><img src="/logo-red.png" alt="" /></div>
          </div> : null}
          {mode === "3d" ? <SceneBoundary onFail={onFail}>
            <AboutScene active={active} mobile={mobile} reduced={reduced} paused={paused || !visible}
              exiting={exiting === "screen"} yaw={yaw} avatarHover={avatarHover} avatarImage={avatarImage}
              anchors={anchors} eventSource={stage} onHover={showPreview} onSelect={select} onReady={onReady} onFail={onFail} />
          </SceneBoundary> : null}
          <div className="about-avatar-control" role="group" aria-label="Girar o avatar do Felipe"
            onPointerEnter={() => setAvatarHover(true)} onPointerLeave={() => setAvatarHover(false)}
            onPointerDown={(event) => {
              if (event.target instanceof HTMLInputElement) return;
              drag.current = { id: event.pointerId, x: event.clientX };
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => {
              if (!drag.current || drag.current.id !== event.pointerId) return;
              const dx = event.clientX - drag.current.x;
              setYaw((current) => dragRotation(current, dx));
              drag.current.x = event.clientX;
            }}
            onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
            onLostPointerCapture={() => { drag.current = null; }}>
            <label className="about-rotation label">Girar avatar
              <input type="range" min={-80} max={80} value={Math.round(yaw * 100)}
                aria-label="Rotação do avatar" aria-valuetext={`${Math.round(yaw * 180 / Math.PI)} graus`}
                onChange={(event) => setYaw(Number(event.target.value) / 100)} />
            </label>
          </div>
        </div>
        <ul className="about-stations" aria-label="Explore os aparelhos">
          {STATIONS.map((station) => {
            const expanded = !enhanced || active === station.id;
            return <li key={station.id} ref={(node) => { anchors.current[station.id] = node ?? undefined; }}
              className="about-station" data-open={expanded}
              onPointerEnter={(event) => { if (event.pointerType === "mouse") showPreview(station.id); }}
              onPointerLeave={() => showPreview(null)}
              onFocus={(event) => { if (event.target instanceof HTMLElement && event.target.matches(":focus-visible")) showPreview(station.id); }}
              onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setPreview(null); }}>
              <h2><button type="button" className="about-station__button" ref={(node) => { buttons.current[station.id] = node ?? undefined; }}
                aria-expanded={expanded} aria-controls={`panel-${station.id}`} id={`control-${station.id}`}
                onClick={() => select(station.id)}>
                <span>{station.label}</span><span className="label">{station.device}</span>
              </button></h2>
              <section className="about-panel" id={`panel-${station.id}`} aria-labelledby={`control-${station.id}`} hidden={!expanded}>
                <div className="about-panel__bar"><span className="label">{station.label}</span>
                  {enhanced ? <button type="button" aria-label={`Fechar ${station.label}`} onClick={() => {
                    buttons.current[station.id]?.focus(); setOpen(null); setPreview(null);
                  }}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8m0-8-8 8" /></svg></button> : null}
                </div>
                <p>{station.body}</p>
                {station.id === "contato" ? <div className="about-panel__links">
                  <a href={`mailto:${EMAIL}`}>{EMAIL}</a><a href={CAL_URL} target="_blank" rel="noopener noreferrer">Marcar uma conversa<span className="sr-only"> (abre em nova aba)</span></a>
                </div> : null}
              </section>
            </li>;
          })}
        </ul>
      </main>
      <footer className="about-bottom">
        <a href="/" className="about-back label" onClick={goHome}>Voltar para a home</a>
        <button type="button" className="about-pause label" aria-pressed={paused} disabled={reduced || !enhanced}
          onClick={() => setPaused((current) => !current)}>{paused ? "Retomar animações" : "Pausar animações"}</button>
      </footer>
    </div>
  );
}
