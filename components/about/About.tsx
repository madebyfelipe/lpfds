"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { SceneBoundary, temWebGL } from "@/components/home/SceneBoundary";
import { IDLE_PAUSE_MS } from "@/components/home/motion";
import { UI } from "@/lib/i18n";
import { CAL_URL, EMAIL, SOCIAL } from "@/lib/site";

const AboutScene = dynamic(() => import("./AboutScene"), { ssr: false });

const ICONS: Record<(typeof SOCIAL)[number]["label"], ReactNode> = {
  Instagram: <><rect x="3.5" y="3.5" width="17" height="17" rx="4.5" /><circle cx="12" cy="12" r="4" /><path d="M17.2 6.8h.01" /></>,
  LinkedIn: <><rect x="3.5" y="3.5" width="17" height="17" rx="2" /><path d="M8 10.5V16M8 7.8v.01M11.5 16v-5.5M11.5 13a2.5 2.5 0 0 1 5 0v3" /></>,
  Behance: <path d="M3 7h4.5a2.5 2.5 0 0 1 0 5H3zM3 12h5a2.5 2.5 0 0 1 0 5H3zM14.5 8h5M14 14h7a3.5 3.5 0 1 0-1 2.6" />,
  TikTok: <path d="M14 3.5v11a3.5 3.5 0 1 1-3.5-3.5M14 3.5c.4 2.4 2.3 4.3 5 4.6" />
};

/**
 * /sobre na mecânica do "about me" do lula.gg: grade em perspectiva ao fundo,
 * painel de vidro, voltar no canto (a TV desliga, components/site/Tv.tsx),
 * objeto 3D à esquerda (foto real do Felipe num CRT), título, texto, contato
 * com ícones e duas ações. A foto estática aparece na hora; o 3D entra por cima
 * depois da primeira pintura e não entra com reduced-motion ou sem WebGL.
 */
export function About({ photo, photoSize, copy }: { photo: string; photoSize: { width: number; height: number }; copy: string[] }) {
  const [mode, setMode] = useState<"still" | "3d">("still");
  const [ready, setReady] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [awake, setAwake] = useState(true);
  const onReady = useCallback(() => setReady(true), []);
  const onFail = useCallback(() => { setMode("still"); setReady(false); }, []);

  useEffect(() => {
    const touch = matchMedia("(hover: none), (max-width: 768px)");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setMobile(touch.matches);
      if (reduced.matches) { setMode("still"); setReady(false); }
    };
    sync();
    touch.addEventListener("change", sync);
    reduced.addEventListener("change", sync);
    // Depois da primeira pintura: a foto já está na tela, o 3D chega por cima.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => { if (!reduced.matches && temWebGL()) setMode("3d"); });
    });
    // Loop dorme com a aba oculta ou sem gesto por um tempo; qualquer gesto acorda.
    let timer = 0;
    const wake = () => {
      setAwake(!document.hidden);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setAwake(false), IDLE_PAUSE_MS);
    };
    const gestures = ["pointermove", "pointerdown", "keydown", "wheel", "scroll", "touchstart", "visibilitychange"] as const;
    gestures.forEach((name) => (name === "visibilitychange" ? document : window).addEventListener(name, wake, { passive: true }));
    wake();
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      touch.removeEventListener("change", sync);
      reduced.removeEventListener("change", sync);
      gestures.forEach((name) => (name === "visibilitychange" ? document : window).removeEventListener(name, wake));
    };
  }, []);

  return (
    <div className="sobre">
      <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
      <div className="sobre__floor" aria-hidden="true" />

      <main id="conteudo" tabIndex={-1} className="sobre__panel">
        <a href="/" className="sobre__back label" aria-label="Voltar para a home">
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5" /></svg>
          Voltar
        </a>

        <div className="sobre__model" data-ready={ready}>
          <div className="sobre__still">
            <img src={photo} alt="Foto de Felipe"width={photoSize.width} height={photoSize.height} fetchPriority="high" />
          </div>
          {mode === "3d" ? (
            <SceneBoundary onFail={onFail}>
              <AboutScene photo={photo} mobile={mobile} paused={!awake} onReady={onReady} onFail={onFail} />
            </SceneBoundary>
          ) : null}
        </div>

        <h1 className="sobre__title">Sobre</h1>

        <div className="sobre__body">
          {copy.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}

          <h2 className="sobre__contact label">Contato</h2>
          <ul className="sobre__social">
            {SOCIAL.map((item) => (
              <li key={item.href}>
                <a href={item.href} target="_blank" rel="noopener noreferrer" aria-label={`${item.label} (abre em nova aba)`}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[item.label]}</svg>
                </a>
              </li>
            ))}
          </ul>

          <div className="sobre__actions">
            <a className="sobre__action sobre__action--primary label" href={CAL_URL} target="_blank" rel="noopener noreferrer">
              <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.5" y="3.5" width="11" height="10" rx="1" /><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" /></svg>
              {UI.pt.conversar15}<span className="sr-only">{UI.pt.novaAba}</span>
            </a>
            <a className="sobre__action label" href={`mailto:${EMAIL}`}>
              <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3.5" width="12" height="9" rx="1" /><path d="m2.5 4.5 5.5 4 5.5-4" /></svg>
              E-mail
            </a>
            <a className="sobre__action label" href="/curriculo-felipe-silva.pdf" download="Curriculo-Felipe-Silva.pdf">
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5v8M4.8 7.6 8 10.8l3.2-3.2M3 13.5h10" /></svg>
              Baixar currículo
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
