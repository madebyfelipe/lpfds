"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { HubHeader } from "./HubHeader";
import { SceneBoundary, temWebGL } from "./SceneBoundary";
import { ENTRY, SECTIONS, objectsOf, sectionOf, type SectionId } from "./hub-data";
import { SceneStill } from "./SceneStill";
import { ENTER_KEY, ENTER_NAVIGATE, FADE_DURATION, IDLE_PAUSE_MS, magnet, RETURN_KEY, unmagnet } from "./motion";
import { playTvOn } from "@/components/site/Tv";

// A cena só entra no cliente e depois da primeira pintura: o menu em HTML
// já está na tela e funciona sozinho; o 3D chega por cima.
const Scene = dynamic(() => import("./Scene"), { ssr: false });

const DISABLED = new Set<SectionId>(SECTIONS.filter((s) => !s.href).map((s) => s.id));

export function Hub({ brand }: { brand: ReactNode }) {
  const hubRef = useRef<HTMLElement>(null);
  const [sceneActive, setSceneActive] = useState<SectionId | null>(null);
  const [menuActive, setMenuActive] = useState<SectionId | null>(null);
  const [focused, setFocused] = useState<SectionId | null>(null);
  const [mode, setMode] = useState<"html" | "3d" | "fallback">("html");
  const [ready, setReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const [visible, setVisible] = useState(true);
  const [idle, setIdle] = useState(false);
  // "screen": a câmera entra no aparelho `target`; "fade": fallback HTML/CSS.
  const [exiting, setExiting] = useState<{ kind: "screen" | "fade"; section: SectionId; target: string } | null>(null);
  const [returnFrom, setReturnFrom] = useState<string | null>(null);
  const active = exiting?.section ?? menuActive ?? sceneActive ?? focused;
  const pending = useRef(false);
  const exitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // Voltando de uma seção: a cena começa dentro do aparelho e recua.
    try {
      const from = sessionStorage.getItem(RETURN_KEY);
      sessionStorage.removeItem(RETURN_KEY);
      setReturnFrom(from);
    } catch { /* sessionStorage bloqueado: entra normal. */ }
    const viewport = matchMedia("(max-width: 860px)");
    const sync = () => setMobile(viewport.matches);
    sync();
    viewport.addEventListener("change", sync);
    let inView = true;
    const update = () => setVisible(inView && !document.hidden);
    // bfcache: a página volta parada dentro da tela; soltar o estado faz a câmera recuar.
    const restore = () => {
      pending.current = false;
      setExiting(null);
      try { sessionStorage.removeItem(RETURN_KEY); sessionStorage.removeItem(ENTER_KEY); } catch { /* ignore */ }
    };
    const observer = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; update(); });
    if (hubRef.current) observer.observe(hubRef.current);
    document.addEventListener("visibilitychange", update);
    window.addEventListener("pageshow", restore);
    // Sem gesto por um tempo, o loop dorme (bateria); qualquer gesto acorda na hora.
    let idleTimer = 0;
    let sleeping = false;
    const wake = () => {
      if (sleeping) { sleeping = false; setIdle(false); }
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => { sleeping = true; setIdle(true); }, IDLE_PAUSE_MS);
    };
    const gestures = ["pointermove", "pointerdown", "keydown", "wheel", "scroll", "touchstart"] as const;
    gestures.forEach((name) => window.addEventListener(name, wake, { passive: true }));
    wake();
    return () => {
      viewport.removeEventListener("change", sync);
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("pageshow", restore);
      gestures.forEach((name) => window.removeEventListener(name, wake));
      window.clearTimeout(idleTimer);
      if (exitTimer.current) clearTimeout(exitTimer.current);
    };
  }, []);

  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);

    if (!temWebGL()) {
      setMode("fallback");
      return () => mq.removeEventListener("change", sync);
    }
    // Depois da primeira pintura, quando o navegador tiver folga.
    const start = () => setMode("3d");
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(start, { timeout: 1200 })
      : window.setTimeout(start, 250);
    return () => {
      mq.removeEventListener("change", sync);
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
    };
  }, []);

  /**
   * Entra na seção. Com WebGL: a câmera avança até a tela, a sala escurece e tudo vai
   * para o preto; a página seguinte abre com a TV ligando. Sem WebGL ou com
   * reduced-motion: fade curto.
   */
  const enter = useCallback((id: SectionId, objectId?: string) => {
    const href = sectionOf(id).href;
    if (!href || pending.current) return;
    pending.current = true;
    const screen = mode === "3d" && ready && !reducedMotion;
    const target = objectId ?? ENTRY[id] ?? objectsOf(id)[0]?.id ?? "";
    const hash = href.startsWith("#");
    setIdle(false);
    setExiting({ kind: screen ? "screen" : "fade", section: id, target });
    try {
      if (!hash) sessionStorage.setItem(ENTER_KEY, screen ? "tv" : "fade");
      if (!hash && screen) sessionStorage.setItem(RETURN_KEY, target);
    } catch { /* sem sessionStorage a página seguinte só não anima. */ }
    exitTimer.current = setTimeout(() => {
      if (!hash) { window.location.assign(href); return; }
      // Hash mantém o componente montado: pula sem rolagem suave, liga a TV na seção e solta a cena (a câmera recua).
      const section = document.querySelector<HTMLElement>(href);
      section?.scrollIntoView({ behavior: "instant", block: "start" });
      history.pushState(null, "", href);
      section?.focus({ preventScroll: true });
      if (screen) playTvOn();
      setExiting(null);
      pending.current = false;
    }, screen ? ENTER_NAVIGATE : FADE_DURATION);
  }, [mode, ready, reducedMotion]);

  const navigate = useCallback((event: MouseEvent<HTMLAnchorElement>, id: SectionId) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    enter(id);
  }, [enter]);

  // Clique ou toque num aparelho entra direto nele; seção sem destino só acende.
  const select = useCallback((id: SectionId, objectId: string) => {
    if (sectionOf(id).href) enter(id, objectId);
    else { setMenuActive(null); setSceneActive(id); }
  }, [enter]);

  const onReady = useCallback(() => setReady(true), []);
  const onFail = useCallback(() => setMode("fallback"), []);
  const onHover = useCallback((id: SectionId | null) => setSceneActive(id), []);

  const legenda = useMemo(() => {
    if (!active) return "";
    const nomes = [...new Set(objectsOf(active).map((o) => o.name))].join(" + ");
    return `${nomes} → ${sectionOf(active).label}`;
  }, [active]);

  return (
    <section ref={hubRef} className="hub" data-active={active ?? undefined} data-exiting={exiting?.kind}
      data-pointer={active && !DISABLED.has(active) && mode === "3d" ? "true" : "false"} aria-labelledby="hub-title">
      <div className="hub__scene" data-mode={mode} data-ready={ready ? "true" : "false"}
        onPointerLeave={(event) => { if (event.pointerType !== "touch") setSceneActive(null); }}>
        {mode !== "3d" || !ready ? <SceneStill /> : null}
        {mode === "3d" ? (
          <SceneBoundary onFail={onFail}>
            <Scene
              active={active}
              disabled={DISABLED}
              reducedMotion={reducedMotion}
              mobile={mobile}
              paused={paused || !visible || (idle && !exiting)}
              exiting={exiting?.kind === "screen" ? exiting.target : null}
              returnFrom={returnFrom}
              eventSource={hubRef}
              onHover={onHover}
              onSelect={select}
              onReady={onReady}
              onFail={onFail}
            />
          </SceneBoundary>
        ) : null}
      </div>

      <HubHeader brand={brand} />

      <div className="hub__main">
        <div className="hub__intro">
          {/* TODO(copy): frase neutra provisória; o Felipe aprova o título. */}
          <h1 id="hub-title" className="hub__title label">
            Design e direção de arte.
          </h1>
        </div>

        <nav className="hub__menu" aria-label="Design e direção de arte">
          <ul>
            {SECTIONS.map((s, index) => {
              const nomes = [...new Set(objectsOf(s.id).map((o) => o.name))].join(" · ");
              const lit = active === s.id;
              const order = { "--i": index } as CSSProperties;
              if (!s.href) {
                return (
                  <li key={s.id} style={order}>
                    <span className="hub-item hub-item--off" aria-disabled="true" data-lit={lit ? "true" : undefined}
                      onPointerEnter={() => setMenuActive(s.id)} onPointerLeave={(event) => { setMenuActive(null); unmagnet(event); }}
                      onPointerMove={magnet}>
                      <span className="hub-item__word">{s.label}</span>
                      {/* TODO(copy): "em breve" provisório. */}
                      <span className="hub-item__meta label">Em breve</span>
                    </span>
                  </li>
                );
              }
              return (
                <li key={s.id} style={order}>
                  <a
                    className="hub-item"
                    href={s.href}
                    onClick={(event) => navigate(event, s.id)}
                    data-lit={lit ? "true" : undefined}
                    onPointerEnter={() => { setSceneActive(null); setMenuActive(s.id); }}
                    onPointerLeave={(event) => { setMenuActive(null); unmagnet(event); }}
                    onPointerMove={magnet}
                    onFocus={() => setFocused(s.id)}
                    onBlur={() => setFocused(null)}
                  >
                    <span className="hub-item__word">{s.label}</span>
                    <span className="hub-item__meta label">{nomes}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      <p className="hub__caption label" aria-hidden="true">
        {legenda}
      </p>
      {/* A câmera entra na tela e a sala apaga: fade para o preto antes da troca de página. */}
      <div className="hub__fade" aria-hidden="true" />

      <div className="hub__player" role="group" aria-label="Controles da cena">
        <button type="button" aria-label={paused ? "Retomar animações" : "Pausar animações"}
          aria-pressed={paused} onClick={() => setPaused((value) => !value)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">{paused
            ? <path d="m9 5 11 7-11 7Z" fill="currentColor" stroke="none" />
            : <path d="M9 5v14M16 5v14" strokeWidth="3" />}</svg>
        </button>
        <button type="button" aria-label={muted ? "Ativar som (controle demonstrativo)" : "Silenciar (controle demonstrativo)"}
          aria-pressed={!muted} onClick={() => setMuted((value) => !value)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 9h4l5-4v14l-5-4H4Z" />
            {muted ? <path d="m17 9 5 6m0-6-5 6" /> : <path d="M17 8c3 2 3 6 0 8M20 5c5 4 5 10 0 14" />}
          </svg>
        </button>
      </div>
    </section>
  );
}
