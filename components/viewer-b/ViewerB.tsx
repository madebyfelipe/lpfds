"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

type Pic = { src: string; width: number; height: number };
export type ViewerItem = {
  slug: string;
  client: string;
  category: string;
  tagline: string;
  cover: Pic;
  pieces: Pic[];
};

type Layout = { cw: number; ch: number; gx: number; gy: number; cols: number; rows: number };

const mod = (a: number, n: number) => ((a % n) + n) % n;
const TAP = 6; // px de folga entre toque e arrasto

// Campo infinito: a grade de capas se repete nas bordas (cols×rows casas,
// casa k mostra o projeto k % N). Só as N primeiras casas entram no Tab;
// as cópias são aria-hidden.
function computeLayout(): Layout {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const cw = vw < 768 ? 172 : 272;
  const ch = Math.round(cw * 1.25);
  const gx = Math.round(cw * 0.4);
  const gy = Math.round(ch * 0.3);
  // +3 casas de sobra para a borda nunca aparecer vazia; colunas em número
  // par porque as ímpares descem meia casa e o laço precisa fechar.
  let cols = Math.max(6, Math.ceil(vw / (cw + gx)) + 3);
  if (cols % 2) cols += 1;
  const rows = Math.max(4, Math.ceil(vh / (ch + gy)) + 3);
  return { cw, ch, gx, gy, cols, rows };
}

export function ViewerB({ items }: { items: ViewerItem[] }) {
  const [mode, setMode] = useState<"grid" | "field">("grid");
  const [layout, setLayout] = useState<Layout | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const cursor = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const openFrom = useRef<DOMRect | null>(null);
  const cam = useRef({ x: 0, y: 0, tx: 0, ty: 0, px: 0, py: 0 });
  const drag = useRef<{ id: number; x: number; y: number; tx: number; ty: number; moved: boolean; vx: number; vy: number; lx: number; ly: number } | null>(null);
  const N = items.length;

  // Movimento só com JS e sem prefers-reduced-motion; senão fica a grade de links.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setMode(mq.matches ? "grid" : "field");
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    if (mode !== "field") return;
    const onResize = () => setLayout(computeLayout());
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [mode]);

  // Laço da câmera: a posição atual persegue o alvo (+ paralaxe do mouse).
  useEffect(() => {
    if (mode !== "field" || !layout || open !== null) return;
    const { cw, ch, gx, gy, cols, rows } = layout;
    const W = cols * (cw + gx);
    const H = rows * (ch + gy);
    let raf = 0;
    const c = cam.current;
    let cx = c.tx + c.px;
    let cy = c.ty + c.py;
    let first = true;
    const tick = () => {
      const ex = c.tx + c.px;
      const ey = c.ty + c.py;
      const dx = ex - cx;
      const dy = ey - cy;
      if (first || Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05) {
        first = false;
        cx += dx * 0.12;
        cy += dy * 0.12;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        cards.current.forEach((el, k) => {
          if (!el) return;
          const col = k % cols;
          const row = Math.floor(k / cols);
          const bx = col * (cw + gx);
          const by = row * (ch + gy) + (col % 2 ? (ch + gy) / 2 : 0);
          const x = mod(bx - cx + vw / 2 - cw / 2 + cw + gx, W) - cw - gx;
          const y = mod(by - cy + vh / 2 - ch / 2 + ch + gy, H) - ch - gy;
          el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mode, layout, open]);

  // Leva a câmera até a casa k pelo caminho mais curto do laço.
  const centerOn = useCallback(
    (k: number) => {
      if (!layout) return;
      const { cw, ch, gx, gy, cols, rows } = layout;
      const W = cols * (cw + gx);
      const H = rows * (ch + gy);
      const col = k % cols;
      const bx = col * (cw + gx);
      const by = Math.floor(k / cols) * (ch + gy) + (col % 2 ? (ch + gy) / 2 : 0);
      const c = cam.current;
      c.tx += mod(bx - c.tx + W / 2, W) - W / 2;
      c.ty += mod(by - c.ty + H / 2, H) - H / 2;
    },
    [layout]
  );

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const c = cam.current;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, tx: c.tx, ty: c.ty, moved: false, vx: 0, vy: 0, lx: e.clientX, ly: e.clientY };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const el = cursor.current;
    if (el && e.pointerType === "mouse") {
      el.style.translate = `${e.clientX}px ${e.clientY}px`;
      el.dataset.on = "";
      el.dataset.label = (e.target as Element).closest(".vb-card") ? "open" : "drag";
    }
    const c = cam.current;
    const d = drag.current;
    if (!d || d.id !== e.pointerId) {
      // Paralaxe: o mouse puxa a câmera de leve para o lado onde está.
      if (e.pointerType === "mouse") {
        c.px = (e.clientX / window.innerWidth - 0.5) * 140;
        c.py = (e.clientY / window.innerHeight - 0.5) * 100;
      }
      return;
    }
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) > TAP) {
      d.moved = true;
      // Captura só depois de virar arrasto: assim o toque simples ainda vira clique na capa.
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
      if (el) el.dataset.label = "dragging";
    }
    if (!d.moved) return;
    d.vx = e.clientX - d.lx;
    d.vy = e.clientY - d.ly;
    d.lx = e.clientX;
    d.ly = e.clientY;
    c.tx = d.tx - dx * 1.4;
    c.ty = d.ty - dy * 1.4;
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (cursor.current) cursor.current.dataset.label = "drag";
    if (d.moved) {
      // Inércia: o último passo do arrasto empurra o alvo um pouco adiante.
      cam.current.tx -= d.vx * 10;
      cam.current.ty -= d.vy * 10;
      return;
    }
    // Toque/clique sem arrasto abre a capa aqui, não no "click": o Chrome
    // engole o click de um toque que vem logo depois de um arrasto.
    if (e.type !== "pointerup") return;
    const card = (e.target as Element).closest(".vb-card");
    const k = cards.current.findIndex((el) => el === card);
    if (k >= 0) openCard(k);
  };

  const onWheel = (e: React.WheelEvent) => {
    cam.current.tx += e.deltaX + (e.shiftKey ? e.deltaY : 0);
    cam.current.ty += e.shiftKey ? 0 : e.deltaY;
  };

  const onStageKey = (e: React.KeyboardEvent) => {
    if (!layout) return;
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!step) return;
    e.preventDefault();
    cam.current.tx += step[0] * (layout.cw + layout.gx);
    cam.current.ty += step[1] * (layout.ch + layout.gy);
  };

  const openCard = (k: number) => {
    openFrom.current = cards.current[k]?.getBoundingClientRect() ?? null;
    setOpen(k % N);
  };

  // Abre o <dialog> (foco preso, Esc e fundo inerte vêm do navegador) e
  // expande a partir do retângulo da capa clicada.
  useEffect(() => {
    const dlg = dialog.current;
    if (open === null || !dlg || dlg.open) return;
    dlg.showModal();
    const r = openFrom.current;
    if (r) {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      dlg.animate(
        [
          { clipPath: `inset(${r.top}px ${vw - r.right}px ${vh - r.bottom}px ${r.left}px)` },
          { clipPath: "inset(0px 0px 0px 0px)" }
        ],
        { duration: 650, easing: "cubic-bezier(0.7, 0, 0.2, 1)" }
      );
    }
  }, [open]);

  const close = () => {
    const k = open;
    dialog.current?.close();
    setOpen(null);
    if (k !== null) {
      centerOn(k);
      cards.current[k]?.focus({ preventScroll: true });
    }
  };

  const go = (dir: 1 | -1) => setOpen((k) => (k === null ? k : mod(k + dir, N)));

  const onDialogKey = (e: React.KeyboardEvent) => {
    if ((e.target as Element).closest(".vb-viewer__strip")) return;
    if (e.key === "ArrowRight") go(1);
    if (e.key === "ArrowLeft") go(-1);
  };

  const header = (
    <header className="vb-bar">
      <Link href="/" className="vb-bar__chip vb-bar__home">
        Made by Felipe
      </Link>
      <h1 className="vb-bar__chip vb-bar__title">
        Portfólio<sup>({N})</sup>
      </h1>
      {mode === "field" || layout ? (
        <button
          type="button"
          className="vb-bar__chip vb-bar__toggle"
          onClick={() => setMode((m) => (m === "field" ? "grid" : "field"))}
        >
          {mode === "field" ? "Ver em lista" : "Explorar"}
        </button>
      ) : null}
    </header>
  );

  if (mode === "grid" || !layout) {
    return (
      <>
        {header}
        <ul className="vb-grid">
          {items.map((item, k) => (
            <li key={item.slug}>
              <Link href={`/portfolio/${item.slug}`} className="vb-grid__link">
                <span className="vb-grid__img">
                  <Image src={item.cover.src} alt="" fill sizes="(max-width: 767px) 50vw, 25vw" priority={k < 4} />
                </span>
                <span className="vb-cap">
                  <span className="vb-cap__client">{item.client}</span>
                  <span className="vb-cap__cat">{item.category}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </>
    );
  }

  const slots = layout.cols * layout.rows;
  const current = open === null ? null : items[open];

  return (
    <>
      {header}
      <div
        className="vb-stage"
        role="region"
        aria-label="Campo de projetos. Arraste, role ou use as setas para explorar."
        style={{ "--vb-cw": `${layout.cw}px`, "--vb-ch": `${layout.ch}px` } as React.CSSProperties}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={() => cursor.current && delete cursor.current.dataset.on}
        onWheel={onWheel}
        onKeyDown={onStageKey}
      >
        {Array.from({ length: slots }, (_, k) => {
          const item = items[k % N];
          const copy = k >= N;
          return (
            <button
              key={k}
              ref={(el) => {
                cards.current[k] = el;
              }}
              type="button"
              className="vb-card"
              tabIndex={copy ? -1 : 0}
              aria-hidden={copy || undefined}
              // detail 0 = Enter/Espaço ou tecnologia assistiva; ponteiro abre no pointerup.
              onClick={(e) => e.detail === 0 && openCard(k)}
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && centerOn(k)}
            >
              <span className="vb-card__img">
                <Image src={item.cover.src} alt="" fill sizes={`${layout.cw}px`} draggable={false} />
              </span>
              <span className="vb-cap">
                <span className="vb-cap__client">{item.client}</span>
                <span className="vb-cap__cat">{item.category}</span>
              </span>
            </button>
          );
        })}
      </div>
      {/* TODO(copy): instrução neutra provisória; trocar pela copy aprovada. */}
      <p className="vb-hint vb-bar__chip">Arraste para explorar. Clique ou toque numa capa para abrir.</p>
      <div ref={cursor} className="vb-cursor" aria-hidden="true">
        <span data-for="drag">Arrastar</span>
        <span data-for="open">Abrir</span>
      </div>

      <dialog
        ref={dialog}
        className="vb-viewer"
        aria-labelledby="vb-viewer-title"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onKeyDown={onDialogKey}
      >
        {current && open !== null ? (
          <div key={current.slug} className="vb-viewer__inner">
            <div className="vb-viewer__top">
              <h2 id="vb-viewer-title" className="vb-viewer__title">
                <span className="vb-cap__cat">{current.category}</span>
                {current.client}
              </h2>
              <span className="vb-viewer__count" aria-hidden="true">
                {String(open + 1).padStart(2, "0")} / {String(N).padStart(2, "0")}
              </span>
              <button type="button" className="vb-btn" onClick={close}>
                Fechar
              </button>
            </div>
            <ul className="vb-viewer__strip" tabIndex={0} aria-label={`Peças de ${current.client}`}>
              {current.pieces.map((pic, i) => (
                <li key={pic.src} className="vb-viewer__piece" style={{ aspectRatio: `${pic.width} / ${pic.height}` }}>
                  <Image
                    src={pic.src}
                    alt={`${current.client}, peça ${i + 1} de ${current.pieces.length}`}
                    fill
                    sizes="(max-width: 767px) 85vw, 50vw"
                    priority={i < 2}
                  />
                </li>
              ))}
            </ul>
            <div className="vb-viewer__foot">
              <p className="vb-viewer__tagline">{current.tagline}</p>
              <Link href={`/portfolio/${current.slug}`} className="vb-viewer__case">
                Ver o case completo →
              </Link>
              <div className="vb-viewer__nav">
                <button type="button" className="vb-btn" onClick={() => go(-1)}>
                  ← Projeto anterior
                </button>
                <button type="button" className="vb-btn" onClick={() => go(1)}>
                  Próximo projeto →
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}
