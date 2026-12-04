"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { CAL_URL } from "@/lib/site";
import { OBJECTS, SECTIONS, objectsOf, sectionOf, type SectionId } from "./hub-data";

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
  const [active, setActive] = useState<SectionId | null>(null);
  const [mode, setMode] = useState<"html" | "3d" | "fallback">("html");
  const [ready, setReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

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

  const go = useCallback(
    (id: SectionId) => {
      const section = sectionOf(id);
      if (!section.href) return;
      document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
      history.replaceState(null, "", section.href);
    },
    [reducedMotion]
  );

  const onReady = useCallback(() => setReady(true), []);
  const onFail = useCallback(() => setMode("fallback"), []);
  const onHover = useCallback((id: SectionId | null) => setActive(id), []);

  // Cursor de mão sobre os objetos clicáveis.
  useEffect(() => {
    const el = hubRef.current;
    if (!el) return;
    el.dataset.pointer = active && !DISABLED.has(active) && mode === "3d" ? "true" : "false";
  }, [active, mode]);

  const legenda = useMemo(() => {
    if (!active) return "";
    const nomes = objectsOf(active).map((o) => o.name).join(" + ");
    return `${nomes} → ${sectionOf(active).label}`;
  }, [active]);

  return (
    <section ref={hubRef} className="hub" data-active={active ?? undefined} aria-labelledby="hub-title">
      <div className="hub__scene" data-mode={mode} data-ready={ready ? "true" : "false"}>
        {mode === "3d" ? (
          <SceneBoundary onFail={onFail}>
            <Scene
              active={active}
              disabled={DISABLED}
              reducedMotion={reducedMotion}
              eventSource={hubRef}
              onHover={onHover}
              onSelect={go}
              onReady={onReady}
              onFail={onFail}
            />
          </SceneBoundary>
        ) : null}
        {mode === "fallback" ? (
          // Sem WebGL: a mesma navegação, em HTML, com os nomes dos objetos.
          <ul className="hub-fallback">
            {OBJECTS.map((o) => {
              const s = sectionOf(o.section);
              const conteudo = (
                <>
                  <span className="hub-fallback__name">{o.name}</span>
                  <span className="label">{s.label}</span>
                </>
              );
              return (
                <li key={o.id}>
                  {s.href ? (
                    <a className="hub-fallback__item" href={s.href}>
                      {conteudo}
                    </a>
                  ) : (
                    <span className="hub-fallback__item" aria-disabled="true">
                      {conteudo}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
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

      <div className="hub__intro">
        {/* TODO(copy): frase neutra provisória; o Felipe aprova o título. */}
        <h1 id="hub-title" className="hub__title">
          Design e direção de arte.
        </h1>
      </div>

      <nav className="hub__menu" aria-label="Seções do site">
        <ul>
          {SECTIONS.map((s) => {
            const nomes = objectsOf(s.id).map((o) => o.name).join(" · ");
            const lit = active === s.id;
            if (!s.href) {
              return (
                <li key={s.id}>
                  <span className="hub-item hub-item--off" aria-disabled="true">
                    <span className="hub-item__word">{s.label}</span>
                    {/* TODO(copy): "em breve" provisório. */}
                    <span className="hub-item__meta label">{nomes} · em breve</span>
                  </span>
                </li>
              );
            }
            return (
              <li key={s.id}>
                <a
                  className="hub-item"
                  href={s.href}
                  data-lit={lit ? "true" : undefined}
                  onPointerEnter={() => setActive(s.id)}
                  onPointerLeave={() => setActive(null)}
                  onFocus={() => setActive(s.id)}
                  onBlur={() => setActive(null)}
                >
                  <span className="hub-item__word">{s.label}</span>
                  <span className="hub-item__meta label">{nomes}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      <p className="hub__caption label" aria-hidden="true">
        {legenda}
      </p>
    </section>
  );
}
