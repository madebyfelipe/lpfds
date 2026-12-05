"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { CAL_URL } from "@/lib/site";
import { y2kSound } from "@/lib/y2k-sound";
import { BootScreen } from "./BootScreen";
import { CrtOs } from "./CrtOs";
import { emitSparkleBurst } from "./DeskProps";
import { SparkleTrail } from "./SparkleTrail";
import {
  IconArrowDown,
  IconExpand,
  IconMonitor,
  IconPause,
  IconPlay,
  IconRefresh,
  IconSpark,
  IconVolumeOff,
  IconVolumeOn
} from "./Y2kIcons";
import {
  CAMERA_BAR_ORDER,
  CAMERA_PRESETS,
  LAVA_PALETTES,
  Y2K_SECTIONS,
  type CameraSpotId,
  type OsWindowId,
  type PortfolioPreview
} from "./y2k-data";

const Scene = dynamic(() => import("./Scene"), { ssr: false });

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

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

const KONAMI = [
  "arrowup",
  "arrowup",
  "arrowdown",
  "arrowdown",
  "arrowleft",
  "arrowright",
  "arrowleft",
  "arrowright",
  "b",
  "a"
];

export function Hub({ projects }: { projects: PortfolioPreview[] }) {
  const [mode, setMode] = useState<"html" | "3d" | "fallback">("html");
  const [ready, setReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Boot BIOS/Win98 pulável (auto-completa em ~2s; desativado em prefers-reduced-motion)
  const [bootVisible, setBootVisible] = useState(true);

  // Estado da câmera 3D e do Mini-OS no monitor CRT
  const [spot, setSpot] = useState<CameraSpotId>("mesa");
  const [activeSection, setActiveSection] = useState<OsWindowId | null>(null);
  const [openWindows, setOpenWindows] = useState<OsWindowId[]>(["portfolio"]);
  const [focusedWindow, setFocusedWindow] = useState<OsWindowId>("portfolio");
  const [osModalOpen, setOsModalOpen] = useState(false);

  // Interações Y2K: Som (mudo por padrão), CD, Lava Lamp, Física, Easter Eggs
  const [soundOn, setSoundOn] = useState(false);
  const [cdPlaying, setCdPlaying] = useState(false);
  const [cdClicks, setCdClicks] = useState(0);
  const [cdTurbo, setCdTurbo] = useState(false);
  const [lavaPalette, setLavaPalette] = useState(0);
  const [rubyMode, setRubyMode] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);

  // Legenda dinâmica e avisos de easter eggs
  const [hoverHint, setHoverHint] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const konamiPos = useRef(0);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 4200);
  }, []);

  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReducedMotion(mq.matches);
      if (mq.matches) setBootVisible(false);
    };
    sync();
    mq.addEventListener("change", sync);

    if (!hasWebGL()) {
      setMode("fallback");
      return () => mq.removeEventListener("change", sync);
    }

    const start = () => setMode("3d");
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(start, { timeout: 900 })
      : window.setTimeout(start, 120);

    return () => {
      mq.removeEventListener("change", sync);
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.y2kTheme = rubyMode ? "ruby" : "aqua";
    return () => {
      delete document.documentElement.dataset.y2kTheme;
    };
  }, [rubyMode]);

  // Easter Egg Konami (↑↑↓↓←→←→BA) + Esc volta para a mesa/fecha modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (osModalOpen) {
          setOsModalOpen(false);
          y2kSound.playWindowClose();
        } else if (spot !== "mesa") {
          setSpot("mesa");
          y2kSound.playClick(0.9);
        }
      }

      const key = e.key.toLowerCase();
      if (key === KONAMI[konamiPos.current]) {
        if (konamiPos.current >= 2 && key.startsWith("arrow")) {
          e.preventDefault();
        }
        konamiPos.current += 1;
        if (konamiPos.current === KONAMI.length) {
          konamiPos.current = 0;
          setRubyMode((prev) => {
            const next = !prev;
            y2kSound.playEasterEgg();
            emitSparkleBurst(window.innerWidth * 0.5, window.innerHeight * 0.4, next);
            setResetSignal((n) => n + 1);
            showToast(next ? "Modo MBF Rubi 2002 ativado" : "Modo Aqua Ice 2002 restaurado");
            return next;
          });
        }
      } else {
        konamiPos.current = key === KONAMI[0] ? 1 : 0;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [osModalOpen, spot, showToast]);

  useEffect(() => {
    y2kSound.setCdState(cdPlaying, cdTurbo);
  }, [cdPlaying, cdTurbo]);

  const toggleSound = useCallback(() => {
    setSoundOn((prev) => {
      const next = y2kSound.setEnabled(!prev);
      showToast(next ? "Áudio Y2K ligado" : "Áudio silenciado");
      return next;
    });
  }, [showToast]);

  const handleOpenWindow = useCallback((win: OsWindowId, flyTo?: CameraSpotId) => {
    setOpenWindows((prev) => (prev.includes(win) ? prev : [...prev, win]));
    setFocusedWindow(win);
    if (flyTo) setSpot(flyTo);
  }, []);

  const handleCloseWindow = useCallback((win: OsWindowId) => {
    setOpenWindows((prev) => {
      const next = prev.filter((w) => w !== win);
      if (next.length > 0) setFocusedWindow(next[next.length - 1]);
      return next;
    });
  }, []);

  const handleFocusWindow = useCallback((win: OsWindowId) => {
    setFocusedWindow(win);
  }, []);

  const handleToggleCd = useCallback(
    (clientX?: number, clientY?: number) => {
      setCdClicks((prev) => {
        const nextCount = prev + 1;
        if (nextCount === 5) {
          setCdTurbo(true);
          setCdPlaying(true);
          handleOpenWindow("amp");
          y2kSound.playEasterEgg();
          emitSparkleBurst(clientX, clientY, rubyMode);
          showToast("Segredo 5x CD: modo Turbo Holográfico desbloqueado");
        } else {
          setCdPlaying((playing) => {
            const nextPlaying = !playing;
            y2kSound.playClick(nextPlaying ? 1.2 : 0.85);
            if (!soundOn && nextPlaying) {
              showToast(`CD girando (${nextCount}/5). Ative Som no topo para ouvir.`);
            } else {
              showToast(nextPlaying ? "CD Mix 2002 tocando" : "CD Mix 2002 pausado");
            }
            return nextPlaying;
          });
        }
        return nextCount;
      });
    },
    [rubyMode, soundOn, showToast, handleOpenWindow]
  );

  const handleCycleLava = useCallback(() => {
    setLavaPalette((prev) => {
      const next = (prev + 1) % LAVA_PALETTES.length;
      y2kSound.playBubblePop();
      showToast(`Lava Lamp: ${LAVA_PALETTES[next].name}`);
      return next;
    });
  }, [showToast]);

  const handleResetPhysics = useCallback(() => {
    y2kSound.playClick(1.15);
    setResetSignal((n) => n + 1);
    setSpot("mesa");
    showToast("Mesa 2002 reorganizada");
  }, [showToast]);

  const handleReplayBoot = useCallback(() => {
    y2kSound.playClick(0.95);
    setOsModalOpen(false);
    setBootVisible(true);
  }, []);

  const handleReady = useCallback(() => setReady(true), []);
  const handleFail = useCallback(() => setMode("fallback"), []);

  const handleHoverHint = useCallback((hint: string | null, section?: OsWindowId | null) => {
    setHoverHint(hint);
    if (section !== undefined) setActiveSection(section);
  }, []);

  const logoSrc = rubyMode ? "/logos/mbf-vermelho-2-trim.png" : "/logos/mbf-azul-2-trim.png";

  return (
    <>
      <BootScreen
        visible={bootVisible && !reducedMotion}
        rubyMode={rubyMode}
        onFinish={() => setBootVisible(false)}
      />

      <SparkleTrail reducedMotion={reducedMotion} rubyMode={rubyMode} />

      <section
        className={`hub y2k-stage ${rubyMode ? "is-ruby" : ""}`}
        data-active={activeSection ?? undefined}
        data-spot={spot}
        aria-labelledby="hub-title"
      >
        {/* Fundo 3D / Fallback sem WebGL */}
        <div
          className="hub__scene y2k-scene"
          data-mode={mode}
          data-ready={ready ? "true" : "false"}
        >
          {mode === "3d" ? (
            <SceneBoundary onFail={handleFail}>
              <Scene
                spot={spot}
                activeSection={activeSection}
                openWindows={openWindows}
                focusedWindow={focusedWindow}
                projects={projects}
                cdPlaying={cdPlaying}
                cdTurbo={cdTurbo}
                lavaPalette={lavaPalette}
                rubyMode={rubyMode}
                soundOn={soundOn}
                reducedMotion={reducedMotion}
                osModalOpen={osModalOpen}
                resetSignal={resetSignal}
                onSelectSpot={setSpot}
                onOpenWindow={handleOpenWindow}
                onCloseWindow={handleCloseWindow}
                onFocusWindow={handleFocusWindow}
                onToggleCd={handleToggleCd}
                onToggleSound={toggleSound}
                onCycleLava={handleCycleLava}
                onHoverHint={handleHoverHint}
                onToast={showToast}
                onReplayBoot={handleReplayBoot}
                onExpandOs={() => setOsModalOpen(true)}
                onReady={handleReady}
                onFail={handleFail}
              />
            </SceneBoundary>
          ) : null}

          {mode === "fallback" ? (
            <div className="y2k-fallback">
              <div className="y2k-fallback__backdrop" aria-hidden="true">
                <div className="y2k-fallback__grid" />
                <span className="y2k-fallback__bubble y2k-fallback__bubble--a" />
                <span className="y2k-fallback__bubble y2k-fallback__bubble--b" />
                <span className="y2k-fallback__bubble y2k-fallback__bubble--c" />
                <IconSpark size={34} className="y2k-fallback__star y2k-fallback__star--a" />
                <IconSpark size={24} className="y2k-fallback__star y2k-fallback__star--b" />
              </div>
              <div className="y2k-fallback__crt-shell">
                <div className="y2k-fallback__bezel-top">
                  <span className="y2k-pixel">MBF-CRT 2002 / MODO HTML</span>
                  <span className="y2k-fallback__led" aria-hidden="true" />
                </div>
                <div className="y2k-fallback__screen">
                  <CrtOs
                    mode="modal"
                    openWindows={openWindows}
                    focusedWindow={focusedWindow}
                    projects={projects}
                    cdPlaying={cdPlaying}
                    cdTurbo={cdTurbo}
                    rubyMode={rubyMode}
                    soundOn={soundOn}
                    onOpenWindow={(w) => handleOpenWindow(w)}
                    onCloseWindow={handleCloseWindow}
                    onFocusWindow={handleFocusWindow}
                    onToggleCd={() => handleToggleCd()}
                    onToggleSound={toggleSound}
                    onReplayBoot={handleReplayBoot}
                  />
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Barra superior Y2K Aqua Glass com links HTML reais */}
        <header className="hub__top y2k-topbar">
          <div className="y2k-topbar__brand">
            <Link href="/" className="y2k-logo-link" aria-label="Made by Felipe, início">
              <img src={logoSrc} alt="Made by Felipe" width={114} height={54} className="y2k-logo-img" />
            </Link>
          </div>

          <nav className="y2k-nav" aria-label="Seções do site">
            <ul>
              {Y2K_SECTIONS.map((s) => {
                const lit = activeSection === s.id;
                return (
                  <li key={s.id}>
                    <a
                      href={s.href}
                      className="hub-item y2k-nav__link"
                      data-lit={lit ? "true" : undefined}
                      onPointerEnter={() => {
                        setActiveSection(s.id);
                        setHoverHint(`${s.objectLabel} · ${s.label}`);
                      }}
                      onPointerLeave={() => {
                        setActiveSection(null);
                        setHoverHint(null);
                      }}
                      onFocus={() => setActiveSection(s.id)}
                      onBlur={() => setActiveSection(null)}
                      onClick={() => {
                        y2kSound.playClick(1.05);
                        handleOpenWindow(s.id);
                      }}
                    >
                      <span>{s.label}</span>
                    </a>
                  </li>
                );
              })}
              <li>
                <Link href="/portfolio" className="y2k-nav__link y2k-nav__link--accent">
                  <span>/portfolio</span>
                </Link>
              </li>
            </ul>
          </nav>

          <div className="y2k-topbar__tools">
            <button
              type="button"
              className={`y2k-bevel-pill ${soundOn ? "is-on" : ""}`}
              aria-pressed={soundOn}
              onClick={toggleSound}
            >
              {soundOn ? <IconVolumeOn size={14} /> : <IconVolumeOff size={14} />}
              <span>{soundOn ? "Som ligado" : "Som"}</span>
            </button>

            <a
              href={CAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="y2k-bevel-pill y2k-bevel-pill--primary y2k-cal-btn"
              onClick={() => y2kSound.playClick(1.1)}
            >
              <span>Conversar 15 min ↗</span>
              <span className="sr-only"> (abre em nova aba)</span>
            </a>
          </div>
        </header>

        {/* Assinatura cromada sem caixa no canto superior esquerdo (deixa a cena 3D respirar) */}
        <div className="hub__main y2k-hero-lockup">
          {/* TODO(copy): título provisório e neutro; o Felipe aprova a copy. */}
          <h1 id="hub-title" className="y2k-chrome-title">
            Design &amp; direção de arte.
          </h1>
          <div className="y2k-hero-lockup__actions">
            {mode !== "fallback" ? (
              <button
                type="button"
                className="y2k-bevel-pill y2k-bevel-pill--primary"
                onClick={() => {
                  y2kSound.playClick(1.1);
                  setSpot((s) => (s === "crt" ? "mesa" : "crt"));
                }}
              >
                <IconMonitor size={13} />
                <span>{spot === "crt" ? "Voltar à mesa" : "Focar CRT"}</span>
              </button>
            ) : null}
            <button
              type="button"
              className={`y2k-bevel-pill ${mode === "fallback" ? "y2k-bevel-pill--primary" : ""}`}
              onClick={() => {
                y2kSound.playWindowOpen();
                setOsModalOpen(true);
              }}
            >
              <IconExpand size={12} />
              <span>Abrir OS</span>
            </button>
          </div>
        </div>

        {/* Toast de feedback e Easter Eggs */}
        {toast ? (
          <div className="y2k-toast" role="status" aria-live="polite">
            {toast}
          </div>
        ) : null}

        {/* Dock inferior compacto em linha única + legenda dinâmica de objeto */}
        <div className="y2k-bottom-bar">
          {hoverHint ? (
            <p className="hub__caption y2k-caption y2k-pixel" aria-live="polite">
              {hoverHint}
            </p>
          ) : (
            <p className="hub__caption y2k-caption y2k-caption--idle y2k-pixel" aria-live="polite">
              {mode === "fallback"
                ? "Interaja com as janelas do MBF-OS ou navegue pelas seções"
                : reducedMotion
                  ? "Use os controles ou o MBF-OS na tela"
                  : "Clique nos objetos · Arraste os disquetes"}
            </p>
          )}

          <div className="y2k-dock" role="toolbar" aria-label={mode === "fallback" ? "Janelas do MBF-OS" : "Câmera e controles da mesa 3D"}>
            {mode === "fallback" ? (
              <div className="y2k-dock__group y2k-dock__spots">
                {(
                  [
                    { id: "portfolio", label: "Portfólio" },
                    { id: "sobre", label: "Sobre" },
                    { id: "servicos", label: "Serviços" },
                    { id: "contato", label: "Contato" },
                    { id: "amp", label: "MBF Amp" }
                  ] as const
                ).map((item) => {
                  const isActive = openWindows.includes(item.id) && focusedWindow === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`y2k-dock__btn ${isActive ? "is-active" : ""}`}
                      aria-pressed={isActive}
                      onClick={() => {
                        y2kSound.playWindowOpen();
                        handleOpenWindow(item.id);
                      }}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="y2k-dock__group y2k-dock__spots">
                {CAMERA_BAR_ORDER.map((id) => {
                  const preset = CAMERA_PRESETS[id];
                  const isActive = spot === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`y2k-dock__btn ${isActive ? "is-active" : ""}`}
                      aria-pressed={isActive}
                      onClick={() => {
                        y2kSound.playClick(1.05);
                        setSpot(id);
                        if (id === "torre") handleOpenWindow("sobre");
                        if (id === "gadgets") handleOpenWindow("servicos");
                        if (id === "nokia") handleOpenWindow("contato");
                        if (id === "cd") handleOpenWindow("amp");
                      }}
                    >
                      {preset.shortLabel}
                    </button>
                  );
                })}
              </div>
            )}

            <span className="y2k-dock__sep" aria-hidden="true" />

            <div className="y2k-dock__group y2k-dock__utils">
              {mode !== "fallback" ? (
                <button
                  type="button"
                  className="y2k-dock__btn"
                  title="Reorganizar objetos na mesa"
                  aria-label="Reorganizar objetos na mesa"
                  onClick={handleResetPhysics}
                >
                  <IconRefresh size={12} />
                  <span className="y2k-dock__lbl">Mesa</span>
                </button>
              ) : null}
              <button
                type="button"
                className={`y2k-dock__btn ${cdPlaying ? "is-active" : ""}`}
                title="Tocar ou pausar o CD Mix 2002"
                aria-label={cdPlaying ? "Pausar CD Mix" : "Tocar CD Mix"}
                onClick={() => handleToggleCd()}
              >
                {cdPlaying ? <IconPause size={11} /> : <IconPlay size={11} />}
                <span>{cdTurbo ? "Turbo" : "CD"}</span>
              </button>
              <button
                type="button"
                className="y2k-dock__btn"
                title="Rever boot BIOS"
                onClick={handleReplayBoot}
              >
                BIOS
              </button>
              {rubyMode ? (
                <button
                  type="button"
                  className="y2k-dock__btn is-active"
                  title="Voltar ao tema Aqua Ice"
                  onClick={() => {
                    y2kSound.playClick();
                    setRubyMode(false);
                  }}
                >
                  Rubi
                </button>
              ) : null}
              <a href="#conteudo" className="y2k-dock__btn y2k-dock__scroll" aria-label="Ir para seções">
                <IconArrowDown size={12} />
                <span className="y2k-dock__lbl">Seções</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Modal expandido do MBF-OS */}
      {osModalOpen ? (
        <div
          className={`y2k-os-modal-backdrop ${rubyMode ? "is-ruby" : ""}`}
          role="dialog"
          aria-modal="true"
          aria-label="MBF-OS 2002 em tela cheia"
          onClick={() => {
            y2kSound.playWindowClose();
            setOsModalOpen(false);
          }}
        >
          <div className="y2k-os-modal-frame" onClick={(e) => e.stopPropagation()}>
            <CrtOs
              mode="modal"
              openWindows={openWindows}
              focusedWindow={focusedWindow}
              projects={projects}
              cdPlaying={cdPlaying}
              cdTurbo={cdTurbo}
              rubyMode={rubyMode}
              soundOn={soundOn}
              onOpenWindow={(w) => handleOpenWindow(w)}
              onCloseWindow={handleCloseWindow}
              onFocusWindow={handleFocusWindow}
              onToggleCd={() => handleToggleCd()}
              onToggleSound={toggleSound}
              onReplayBoot={handleReplayBoot}
              onCloseModal={() => {
                y2kSound.playWindowClose();
                setOsModalOpen(false);
              }}
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
