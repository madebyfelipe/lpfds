"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { CAL_URL, EMAIL, SOCIAL } from "@/lib/site";
import { y2kSound } from "@/lib/y2k-sound";
import { Y2K_SERVICES, type OsWindowId, type PortfolioPreview } from "./y2k-data";

type WindowPos = { x: number; y: number };

const DEFAULT_POSITIONS: Record<OsWindowId, WindowPos> = {
  portfolio: { x: 82, y: 18 },
  sobre: { x: 112, y: 34 },
  servicos: { x: 96, y: 42 },
  contato: { x: 126, y: 28 }
};

const WINDOW_TITLES: Record<OsWindowId, { title: string; code: string }> = {
  portfolio: { title: "Portfólio — Made by Felipe", code: "C:\\MBF\\PORTFOLIO" },
  sobre: { title: "Sobre — Estúdio", code: "C:\\MBF\\SOBRE.TXT" },
  servicos: { title: "Serviços — Disciplinas", code: "C:\\MBF\\SERVICOS.SYS" },
  contato: { title: "Contato — Fale com o Felipe", code: "C:\\MBF\\CONTATO.COM" }
};

export type CrtOsProps = {
  /** Renderizado dentro do monitor 3D ("crt") ou em janela expandida/fallback ("modal"). */
  mode: "crt" | "modal";
  openWindows: OsWindowId[];
  focusedWindow: OsWindowId;
  projects: PortfolioPreview[];
  cdPlaying: boolean;
  cdTurbo: boolean;
  rubyMode: boolean;
  onOpenWindow: (id: OsWindowId) => void;
  onCloseWindow: (id: OsWindowId) => void;
  onFocusWindow: (id: OsWindowId) => void;
  onToggleCd: () => void;
  onReplayBoot: () => void;
  onExpandModal?: () => void;
  onCloseModal?: () => void;
  onRequestFocusCrt?: () => void;
};

export function CrtOs({
  mode,
  openWindows,
  focusedWindow,
  projects,
  cdPlaying,
  cdTurbo,
  rubyMode,
  onOpenWindow,
  onCloseWindow,
  onFocusWindow,
  onToggleCd,
  onReplayBoot,
  onExpandModal,
  onCloseModal,
  onRequestFocusCrt
}: CrtOsProps) {
  const desktopRef = useRef<HTMLDivElement>(null);
  const [positions, setPositions] = useState<Record<OsWindowId, WindowPos>>(DEFAULT_POSITIONS);
  const [compactModal, setCompactModal] = useState(false);
  const [clockText, setClockText] = useState("20:02");
  const [startMenuOpen, setStartMenuOpen] = useState(false);

  useEffect(() => {
    if (mode !== "modal") return;
    const sync = () => {
      const narrow = window.innerWidth <= 640;
      setCompactModal(narrow);
      if (narrow) {
        setPositions({
          portfolio: { x: 8, y: 66 },
          sobre: { x: 10, y: 72 },
          servicos: { x: 8, y: 74 },
          contato: { x: 10, y: 70 }
        });
      }
    };
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, [mode]);

  const dragRef = useRef<{
    id: OsWindowId;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    scaleX: number;
    scaleY: number;
  } | null>(null);

  useEffect(() => {
    const syncClock = () => {
      const d = new Date();
      const hh = String(d.getHours()).padStart(2, "0");
      const mm = String(d.getMinutes()).padStart(2, "0");
      setClockText(`${hh}:${mm}`);
    };
    syncClock();
    const id = window.setInterval(syncClock, 30000);
    return () => window.clearInterval(id);
  }, []);

  const startWindowDrag = useCallback(
    (id: OsWindowId, e: React.PointerEvent<HTMLElement>) => {
      if ((e.target as HTMLElement).closest("button")) return;
      e.stopPropagation();
      onFocusWindow(id);
      const desktopEl = desktopRef.current;
      if (!desktopEl) return;
      const rect = desktopEl.getBoundingClientRect();
      // Compensa a escala CSS3D quando renderizado dentro do monitor CRT
      const scaleX = desktopEl.offsetWidth / Math.max(1, rect.width);
      const scaleY = desktopEl.offsetHeight / Math.max(1, rect.height);
      const pos = positions[id];
      dragRef.current = {
        id,
        startClientX: e.clientX,
        startClientY: e.clientY,
        origX: pos.x,
        origY: pos.y,
        scaleX,
        scaleY
      };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    },
    [onFocusWindow, positions]
  );

  const moveWindowDrag = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const d = dragRef.current;
    const desktopEl = desktopRef.current;
    if (!d || !desktopEl) return;
    e.stopPropagation();
    const dx = (e.clientX - d.startClientX) * d.scaleX;
    const dy = (e.clientY - d.startClientY) * d.scaleY;
    const maxX = Math.max(24, desktopEl.offsetWidth - 220);
    const maxY = Math.max(20, desktopEl.offsetHeight - 140);
    setPositions((prev) => ({
      ...prev,
      [d.id]: {
        x: Math.max(6, Math.min(maxX, d.origX + dx)),
        y: Math.max(6, Math.min(maxY, d.origY + dy))
      }
    }));
  }, []);

  const endWindowDrag = useCallback((e: React.PointerEvent<HTMLElement>) => {
    if (!dragRef.current) return;
    e.stopPropagation();
    dragRef.current = null;
  }, []);

  const logoSrc = rubyMode ? "/logos/mbf-vermelho-2-trim.png" : "/logos/mbf-azul-2-trim.png";

  return (
    <div
      className={`mbf-os mbf-os--${mode} ${compactModal ? "is-compact" : ""} ${rubyMode ? "is-ruby" : ""}`}
      onPointerDown={(e) => {
        e.stopPropagation();
        if (mode === "crt" && onRequestFocusCrt) {
          // Clicar dentro da tela CRT já garante foco nítido
        }
      }}
    >
      {/* Área de trabalho interna */}
      <div
        ref={desktopRef}
        className="mbf-os__desktop"
        onClick={() => {
          if (startMenuOpen) setStartMenuOpen(false);
        }}
      >
        {/* Marca d'água Y2K no papel de parede */}
        <div className="mbf-os__wallpaper-mark" aria-hidden="true">
          <img src={logoSrc} alt="" width={220} height={106} />
          <span className="mbf-os__wallpaper-ver">MBF-OS 2002 · {rubyMode ? "RUBI" : "AQUA"}</span>
        </div>

        {/* Ícones da área de trabalho */}
        <div className="mbf-os__icons" role="toolbar" aria-label="Aplicativos do MBF-OS">
          {(
            [
              { id: "portfolio", label: "Portfólio", icon: "📁" },
              { id: "sobre", label: "Sobre", icon: "💿" },
              { id: "servicos", label: "Serviços", icon: "⚡" },
              { id: "contato", label: "Contato", icon: "📟" }
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              className={`mbf-os__icon ${openWindows.includes(item.id) && focusedWindow === item.id ? "is-active" : ""}`}
              onClick={(e) => {
                e.stopPropagation();
                y2kSound.playWindowOpen();
                onOpenWindow(item.id);
              }}
            >
              <span className="mbf-os__icon-glyph" aria-hidden="true">
                {item.icon}
              </span>
              <span className="mbf-os__icon-label">{item.label}</span>
            </button>
          ))}

          <button
            type="button"
            className={`mbf-os__icon ${cdPlaying ? "is-active" : ""}`}
            onClick={(e) => {
              e.stopPropagation();
              onToggleCd();
            }}
          >
            <span className="mbf-os__icon-glyph" aria-hidden="true">
              {cdTurbo ? "✦" : "♫"}
            </span>
            <span className="mbf-os__icon-label">{cdPlaying ? "Pausar CD" : "Mix 2002"}</span>
          </button>

          {mode === "crt" && onExpandModal ? (
            <button
              type="button"
              className="mbf-os__icon"
              onClick={(e) => {
                e.stopPropagation();
                y2kSound.playClick(1.1);
                onExpandModal();
              }}
            >
              <span className="mbf-os__icon-glyph" aria-hidden="true">
                ⤢
              </span>
              <span className="mbf-os__icon-label">Ampliar</span>
            </button>
          ) : null}
        </div>

        {/* Janelas arrastáveis */}
        {openWindows.map((winId, idx) => {
          const isFocused = focusedWindow === winId;
          const pos = positions[winId];
          const meta = WINDOW_TITLES[winId];
          return (
            <section
              key={winId}
              className={`mbf-win ${isFocused ? "is-focused" : ""}`}
              style={{
                left: `${pos.x}px`,
                top: `${pos.y}px`,
                zIndex: isFocused ? 30 : 10 + idx
              }}
              aria-label={meta.title}
              onPointerDown={(e) => {
                e.stopPropagation();
                onFocusWindow(winId);
              }}
            >
              <header
                className="mbf-win__bar"
                onPointerDown={(e) => startWindowDrag(winId, e)}
                onPointerMove={moveWindowDrag}
                onPointerUp={endWindowDrag}
                onPointerCancel={endWindowDrag}
              >
                <span className="mbf-win__title">
                  <span className="mbf-win__spark" aria-hidden="true">
                    ✦
                  </span>
                  {meta.title}
                </span>
                <div className="mbf-win__controls">
                  {mode === "crt" && onRequestFocusCrt ? (
                    <button
                      type="button"
                      className="mbf-win__btn"
                      title="Aproximar câmera na tela"
                      aria-label="Aproximar câmera na tela"
                      onClick={(e) => {
                        e.stopPropagation();
                        y2kSound.playClick(1.1);
                        onRequestFocusCrt();
                      }}
                    >
                      □
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="mbf-win__btn mbf-win__btn--close"
                    title="Fechar janela"
                    aria-label={`Fechar ${meta.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      y2kSound.playWindowClose();
                      onCloseWindow(winId);
                    }}
                  >
                    ×
                  </button>
                </div>
              </header>

              <div className="mbf-win__addr">
                <span>{meta.code}</span>
                <span>arraste a barra ↕</span>
              </div>

              <div className="mbf-win__body">
                {winId === "portfolio" ? (
                  <div className="mbf-win__portfolio">
                    <div className="mbf-win__lead-row">
                      <p className="mbf-win__caption">
                        Cases reais publicados ({projects.length} projetos)
                      </p>
                      <Link href="/portfolio" className="mbf-bevel-btn mbf-bevel-btn--primary">
                        Abrir /portfolio ↗
                      </Link>
                    </div>
                    <ul className="mbf-win__grid">
                      {projects.slice(0, 6).map((p) => (
                        <li key={p.slug}>
                          <Link href={`/portfolio/${p.slug}`} className="mbf-win__card">
                            <span className="mbf-win__thumb">
                              <img src={p.cover} alt={p.client} loading="lazy" />
                            </span>
                            <span className="mbf-win__card-info">
                              <strong>{p.client}</strong>
                              <span>{p.category}</span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {winId === "sobre" ? (
                  <div className="mbf-win__about">
                    <div className="mbf-win__about-top">
                      <img
                        src="/eu.jpg"
                        alt="Felipe trabalhando no notebook em frente a uma estante de livros"
                        className="mbf-win__avatar"
                      />
                      <div>
                        <h3 className="mbf-win__h3">Made by Felipe</h3>
                        <p className="mbf-win__tag">Sorocaba (SP), Brasil</p>
                        {/* TODO(copy): texto do "Sobre" provisório e neutro; o Felipe aprova. */}
                        <p className="mbf-win__p">
                          Estúdio de design e direção de arte de Felipe. Identidades visuais, sites e conteúdo
                          digital com acabamento sob medida.
                        </p>
                      </div>
                    </div>
                    <div className="mbf-win__actions">
                      <Link href="/portfolio" className="mbf-bevel-btn mbf-bevel-btn--primary">
                        Ver portfólio ↗
                      </Link>
                      <a href={CAL_URL} target="_blank" rel="noopener noreferrer" className="mbf-bevel-btn">
                        Conversar 15 min ↗
                      </a>
                    </div>
                  </div>
                ) : null}

                {winId === "servicos" ? (
                  <div className="mbf-win__services">
                    {/* TODO(copy): lista de disciplinas provisória, alinhada às categorias reais do portfólio. */}
                    <ul className="mbf-win__srv-list">
                      {Y2K_SERVICES.map((srv) => (
                        <li key={srv.code} className="mbf-win__srv-item">
                          <span className="mbf-win__srv-code">{srv.code}</span>
                          <div>
                            <strong>{srv.title}</strong>
                            <p>{srv.summary}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                    <div className="mbf-win__actions">
                      <Link href="/portfolio" className="mbf-bevel-btn mbf-bevel-btn--primary">
                        Ver projetos reais ↗
                      </Link>
                    </div>
                  </div>
                ) : null}

                {winId === "contato" ? (
                  <div className="mbf-win__contact">
                    <a
                      href={CAL_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mbf-bevel-btn mbf-bevel-btn--primary mbf-win__cta-full"
                    >
                      ✦ Agendar conversa de 15 minutos (cal.com) ↗
                    </a>
                    <a href={`mailto:${EMAIL}`} className="mbf-win__contact-row">
                      <span>E-mail</span>
                      <strong>{EMAIL}</strong>
                    </a>
                    <div className="mbf-win__social-row">
                      {SOCIAL.map((s) => (
                        <a
                          key={s.href}
                          href={s.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mbf-bevel-btn"
                        >
                          {s.label} ↗
                        </a>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            </section>
          );
        })}

        {/* Menu Iniciar retrô */}
        {startMenuOpen ? (
          <div
            className="mbf-os__start-menu"
            role="menu"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mbf-os__start-rail">MBF 2002</div>
            <div className="mbf-os__start-items">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onOpenWindow("portfolio");
                  setStartMenuOpen(false);
                }}
              >
                📁 Portfólio
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onOpenWindow("sobre");
                  setStartMenuOpen(false);
                }}
              >
                💿 Sobre o Estúdio
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onOpenWindow("servicos");
                  setStartMenuOpen(false);
                }}
              >
                ⚡ Serviços
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onOpenWindow("contato");
                  setStartMenuOpen(false);
                }}
              >
                📟 Contato
              </button>
              <hr />
              <Link href="/portfolio" role="menuitem">
                🌐 Abrir /portfolio ↗
              </Link>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setStartMenuOpen(false);
                  onReplayBoot();
                }}
              >
                ↻ Reiniciar BIOS
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {/* Barra de tarefas inferior */}
      <footer className="mbf-os__taskbar">
        <button
          type="button"
          className={`mbf-os__start-btn ${startMenuOpen ? "is-open" : ""}`}
          onClick={(e) => {
            e.stopPropagation();
            y2kSound.playClick(1.05);
            setStartMenuOpen((v) => !v);
          }}
        >
          <span aria-hidden="true">✦</span> Iniciar
        </button>

        <div className="mbf-os__tasks">
          {openWindows.map((w) => (
            <button
              key={w}
              type="button"
              className={`mbf-os__task ${focusedWindow === w ? "is-active" : ""}`}
              onClick={(e) => {
                e.stopPropagation();
                y2kSound.playClick();
                onFocusWindow(w);
              }}
            >
              {w.toUpperCase()}
            </button>
          ))}
        </div>

        <div className="mbf-os__tray">
          {cdPlaying ? <span className="mbf-os__cd-pill">{cdTurbo ? "★ TURBO" : "♪ CD"}</span> : null}
          <span className="mbf-os__clock">{clockText}</span>
          {mode === "modal" && onCloseModal ? (
            <button
              type="button"
              className="mbf-os__task mbf-os__task--exit"
              onClick={onCloseModal}
            >
              Fechar ×
            </button>
          ) : null}
        </div>
      </footer>

      {/* Vidro CRT + scanlines sutis */}
      <div className="mbf-os__scanlines" aria-hidden="true" />
    </div>
  );
}
