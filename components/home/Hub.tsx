"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { CAL_URL } from "@/lib/site";
import { SECTIONS, objectsOf, sectionOf, type SectionId } from "./hub-data";
import { SceneStill } from "./SceneStill";
import { activateTouch, EXIT_DURATION } from "./motion";

// A cena só entra no cliente e depois da primeira pintura: o menu em HTML
// já está na tela e funciona sozinho; o 3D chega por cima.
const Scene = dynamic(() => import("./Scene"), { ssr: false });

function temWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Se o WebGL quebrar no meio do caminho, cai para a navegação em HTML. */
class SceneBoundary extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const DISABLED = new Set<SectionId>(SECTIONS.filter((s) => !s.href).map((s) => s.id));

export function Hub({ brand }: { brand: ReactNode }) {
  const hubRef = useRef<HTMLElement>(null);
  const [sceneActive, setSceneActive] = useState<SectionId | null>(null);
  const [menuActive, setMenuActive] = useState<SectionId | null>(null);
  const [focused, setFocused] = useState<SectionId | null>(null);
  const active = menuActive ?? sceneActive ?? focused;
  const links = useRef<Partial<Record<SectionId, HTMLAnchorElement>>>({});
  const [mode, setMode] = useState<"html" | "3d" | "fallback">("html");
  const [ready, setReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const [visible, setVisible] = useState(true);
  const [exiting, setExiting] = useState<SectionId | null>(null);
  const armed = useRef<SectionId | null>(null);
  const pending = useRef(false);
  const exitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const viewport = matchMedia("(max-width: 860px)");
    const sync = () => { setMobile(viewport.matches); armed.current = null; };
    sync();
    viewport.addEventListener("change", sync);
    let inView = true;
    const update = () => setVisible(inView && !document.hidden);
    const restore = () => { pending.current = false; setExiting(null); };
    const observer = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; update(); });
    if (hubRef.current) observer.observe(hubRef.current);
    document.addEventListener("visibilitychange", update);
    window.addEventListener("pageshow", restore);
    return () => {
      viewport.removeEventListener("change", sync);
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("pageshow", restore);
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

  const navigate = useCallback((event: MouseEvent<HTMLAnchorElement>, id: SectionId) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (mode !== "3d" || !ready || reducedMotion) return;
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    setExiting(id);
    const href = sectionOf(id).href!;
    exitTimer.current = setTimeout(() => {
      window.location.assign(href);
      // Hash navigation keeps this component mounted.
      if (href.startsWith("#")) {
        setExiting(null);
        pending.current = false;
        document.querySelector<HTMLElement>(href)?.focus({ preventScroll: true });
      }
    }, EXIT_DURATION);
  }, [mode, ready, reducedMotion]);

  const go = useCallback((id: SectionId, touch: boolean) => {
    if (touch && activateTouch(armed.current, id) === "preview") {
      armed.current = id;
      setMenuActive(null);
      setSceneActive(id);
      return;
    }
    links.current[id]?.click();
  }, []);

  const onReady = useCallback(() => setReady(true), []);
  const onFail = useCallback(() => setMode("fallback"), []);
  const onHover = useCallback((id: SectionId | null) => setSceneActive(id), []);

  const legenda = useMemo(() => {
    if (!active) return "";
    const nomes = [...new Set(objectsOf(active).map((o) => o.name))].join(" + ");
    return `${nomes} → ${sectionOf(active).label}`;
  }, [active]);

  return (
    <section ref={hubRef} className="hub" data-active={active ?? undefined} data-exiting={exiting ? "true" : undefined}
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
              paused={paused || !visible}
              exiting={exiting}
              eventSource={hubRef}
              onHover={onHover}
              onSelect={go}
              onReady={onReady}
              onFail={onFail}
            />
          </SceneBoundary>
        ) : null}
      </div>

      <header className="hub__top">
        <a href="/" className="hub__logo" aria-label="Made by Felipe — início">
          {brand}
        </a>
        <div className="hub__tools">
          <a className="hub__cal label" href={CAL_URL} target="_blank" rel="noopener noreferrer">
            Conversar por 15 minutos
            <span className="sr-only"> (abre em nova aba)</span>
          </a>
          <ThemeToggle />
        </div>
      </header>

      <div className="hub__main">
        <div className="hub__intro">
          {/* TODO(copy): frase neutra provisória; o Felipe aprova o título. */}
          <h1 id="hub-title" className="hub__title label">
            Design e direção de arte.
          </h1>
        </div>

        <nav className="hub__menu" aria-label="Design e direção de arte">
          <ul>
            {SECTIONS.map((s) => {
              const nomes = [...new Set(objectsOf(s.id).map((o) => o.name))].join(" · ");
              const lit = active === s.id;
              if (!s.href) {
                return (
                  <li key={s.id}>
                    <span className="hub-item hub-item--off" aria-disabled="true" data-lit={lit ? "true" : undefined}
                      onPointerEnter={() => setMenuActive(s.id)} onPointerLeave={() => setMenuActive(null)}>
                      <span className="hub-item__word">{s.label}</span>
                      {/* TODO(copy): "em breve" provisório. */}
                      <span className="hub-item__meta label">Em breve</span>
                    </span>
                  </li>
                );
              }
              return (
                <li key={s.id}>
                  <a
                    className="hub-item"
                    ref={(element) => { links.current[s.id] = element ?? undefined; }}
                    href={s.href}
                    onClick={(event) => navigate(event, s.id)}
                    data-lit={lit ? "true" : undefined}
                    onPointerEnter={() => { setSceneActive(null); setMenuActive(s.id); }}
                    onPointerLeave={() => setMenuActive(null)}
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
