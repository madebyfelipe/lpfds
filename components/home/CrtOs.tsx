"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { CAL_URL, EMAIL, SOCIAL } from "@/lib/site";
import { y2kSound } from "@/lib/y2k-sound";
import {
  IconBolt,
  IconDisc,
  IconEqualizer,
  IconExpand,
  IconFolder,
  IconGlobe,
  IconPause,
  IconPhone,
  IconPlay,
  IconRefresh,
  IconSpark,
  IconVolumeOff,
  IconVolumeOn
} from "./Y2kIcons";
import { Y2K_SERVICES, type OsWindowId, type PortfolioPreview } from "./y2k-data";

type WindowPos = { x: number; y: number };

const DEFAULT_POSITIONS: Record<OsWindowId, WindowPos> = {
  portfolio: { x: 84, y: 16 },
  sobre: { x: 108, y: 30 },
  servicos: { x: 94, y: 36 },
  contato: { x: 118, y: 24 },
  amp: { x: 132, y: 48 }
};

const WINDOW_TITLES: Record<OsWindowId, { title: string; code: string }> = {
  portfolio: { title: "Portfólio", code: "C:\\MBF\\PORTFOLIO" },
  sobre: { title: "Sobre", code: "C:\\MBF\\SOBRE.TXT" },
  servicos: { title: "Serviços", code: "C:\\MBF\\SERVICOS.SYS" },
  contato: { title: "Contato", code: "C:\\MBF\\CONTATO.COM" },
  amp: { title: "MBF Amp 2002", code: "C:\\MBF\\AUDIO\\MIX02.WAV" }
};

export type CrtOsProps = {
  mode: "crt" | "modal";
  openWindows: OsWindowId[];
  focusedWindow: OsWindowId;
  projects: PortfolioPreview[];
  cdPlaying: boolean;
  cdTurbo: boolean;
  rubyMode: boolean;
  soundOn: boolean;
  degaussing?: boolean;
  onOpenWindow: (id: OsWindowId) => void;
  onCloseWindow: (id: OsWindowId) => void;
  onFocusWindow: (id: OsWindowId) => void;
  onToggleCd: () => void;
  onToggleSound: () => void;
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
  soundOn,
  degaussing = false,
  onOpenWindow,
  onCloseWindow,
  onFocusWindow,
  onToggleCd,
  onToggleSound,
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
          portfolio: { x: 8, y: 64 },
          sobre: { x: 10, y: 68 },
          servicos: { x: 8, y: 70 },
          contato: { x: 10, y: 66 },
          amp: { x: 10, y: 72 }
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

  const desktopIcons: ReadonlyArray<{ id: OsWindowId; label: string; icon: React.ReactNode }> = [
    { id: "portfolio", label: "Portfólio", icon: <IconFolder size={20} /> },
    { id: "sobre", label: "Sobre", icon: <IconDisc size={20} /> },
    { id: "servicos", label: "Serviços", icon: <IconBolt size={20} /> },
    { id: "contato", label: "Contato", icon: <IconPhone size={20} /> },
    { id: "amp", label: "MBF Amp", icon: <IconEqualizer size={20} /> }
  ];

  return (
    <div
      className={`mbf-os mbf-os--${mode} ${compactModal ? "is-compact" : ""} ${rubyMode ? "is-ruby" : ""} ${degaussing ? "is-degauss" : ""}`}
      onPointerDown={(e) => {
        e.stopPropagation();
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

        {/* Ícones da área de trabalho com SVGs Y2K dedicados */}
        <div className="mbf-os__icons" role="toolbar" aria-label="Aplicativos do MBF-OS">
          {desktopIcons.map((item) => (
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
                <IconExpand size={17} />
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
              className={`mbf-win ${winId === "amp" ? "mbf-win--amp" : ""} ${isFocused ? "is-focused" : ""}`}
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
                  <IconSpark size={11} className="mbf-win__spark" />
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
              </div>

              <div className="mbf-win__body">
                {winId === "portfolio" ? (
                  <div className="mbf-win__portfolio">
                    <div className="mbf-win__lead-row">
                      <p className="mbf-win__caption">{projects.length} projetos publicados</p>
                      <Link href="/portfolio" className="mbf-bevel-btn mbf-bevel-btn--primary">
                        Abrir /portfolio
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
                        Ver portfólio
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
                        <li key={srv.id} className="mbf-win__srv-item">
                          <span className="mbf-win__srv-cat">{srv.category}</span>
                          <strong>{srv.title}</strong>
                          <p>{srv.summary}</p>
                        </li>
                      ))}
                    </ul>
                    <div className="mbf-win__actions">
                      <Link href="/portfolio" className="mbf-bevel-btn mbf-bevel-btn--primary">
                        Ver projetos reais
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
                      Agendar conversa de 15 minutos ↗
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

                {winId === "amp" ? (
                  <div className="mbf-amp">
                    <div className={`mbf-amp__screen ${cdPlaying ? "is-playing" : ""} ${cdTurbo ? "is-turbo" : ""}`}>
                      <div className="mbf-amp__meta">
                        <span className="mbf-amp__track">
                          {cdTurbo ? "02 // HYPER TURBO MIX (5X)" : "01 // MBF ICE AQUA MIX (2002)"}
                        </span>
                        <span className="mbf-amp__status">{cdPlaying ? "TOCANDO" : "PAUSADO"}</span>
                      </div>
                      <div className="mbf-amp__eq" aria-hidden="true">
                        {Array.from({ length: 12 }).map((_, i) => (
                          <span
                            key={i}
                            className="mbf-amp__bar"
                            style={{ animationDelay: `${(i % 6) * 90}ms` }}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="mbf-amp__controls">
                      <button
                        type="button"
                        className="mbf-bevel-btn mbf-bevel-btn--primary"
                        onClick={onToggleCd}
                      >
                        {cdPlaying ? <IconPause size={11} /> : <IconPlay size={11} />}
                        <span>{cdPlaying ? "Pausar CD" : "Tocar CD"}</span>
                      </button>
                      <button type="button" className="mbf-bevel-btn" onClick={onToggleSound}>
                        {soundOn ? <IconVolumeOn size={13} /> : <IconVolumeOff size={13} />}
                        <span>{soundOn ? "Som ligado" : "Ligar som"}</span>
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </section>
          );
        })}

        {/* Menu Iniciar retrô */}
        {startMenuOpen ? (
          <div className="mbf-os__start-menu" role="menu" onClick={(e) => e.stopPropagation()}>
            <div className="mbf-os__start-rail">MBF 2002</div>
            <div className="mbf-os__start-items">
              {desktopIcons.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onOpenWindow(item.id);
                    setStartMenuOpen(false);
                  }}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
              <hr />
              <Link href="/portfolio" role="menuitem">
                <IconGlobe size={15} />
                <span>Abrir /portfolio</span>
              </Link>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setStartMenuOpen(false);
                  onReplayBoot();
                }}
              >
                <IconRefresh size={14} />
                <span>Reiniciar BIOS</span>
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
          <IconSpark size={11} />
          <span>Iniciar</span>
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
              {WINDOW_TITLES[w].title}
            </button>
          ))}
        </div>

        <div className="mbf-os__tray">
          {cdPlaying ? (
            <button
              type="button"
              className="mbf-os__cd-pill"
              onClick={(e) => {
                e.stopPropagation();
                onOpenWindow("amp");
              }}
            >
              {cdTurbo ? "TURBO" : "CD"}
            </button>
          ) : null}
          <span className="mbf-os__clock">{clockText}</span>
          {mode === "modal" && onCloseModal ? (
            <button type="button" className="mbf-os__task mbf-os__task--exit" onClick={onCloseModal}>
              Fechar
            </button>
          ) : null}
        </div>
      </footer>

      {/* Vidro CRT + scanlines sutis */}
      <div className="mbf-os__scanlines" aria-hidden="true" />
    </div>
  );
}
