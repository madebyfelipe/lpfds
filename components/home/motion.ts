export const STAGGER = 0.08;
export const MOBILE_CABLE_COUNT = 32;
/** Entrada no monitor: a câmera avança, a sala escurece, fade para preto e a página troca. */
export const ENTER_DOLLY = 0.95;
export const ENTER_NAVIGATE = 1000;
/** Fallback sem WebGL ou com reduced-motion: só um fade curto. */
export const FADE_DURATION = 180;
/** TV desligando (linha → ponto) antes de sair de uma seção para a home. */
export const TV_OFF_DURATION = 620;
/** Quadros da sombra de contato: cobre a queda da pilha (~2,5 s a 60 fps) e congela. */
export const SHADOW_FRAMES = 150;
/** Sem interação por este tempo, o loop da cena dorme até o próximo gesto. */
export const IDLE_PAUSE_MS = 12000;
/** Chaves de sessionStorage lidas pela página seguinte. */
export const ENTER_KEY = "mbf-enter";
export const RETURN_KEY = "mbf-return";

/** Ease-out with a small overshoot; starts above its support and settles exactly. */
export function dropOffset(time: number, index: number, mobile: boolean) {
  const duration = mobile ? 0.38 : 0.65;
  const p = Math.max(0, Math.min(1, (time - index * STAGGER * (mobile ? 0.45 : 1)) / duration));
  const q = p - 1;
  return -(2.05 * q * q * q + 1.05 * q * q) * (mobile ? 2 : 3.8);
}

export type Spring = { x: number; v: number };

/** Mola amortecida (Euler semi-implícito); dt limitado para não explodir em abas lentas. */
export function spring(s: Spring, target: number, dt: number, stiffness = 70, damping = 12) {
  const step = Math.min(dt, 0.05);
  s.v += (stiffness * (target - s.x) - damping * s.v) * step;
  s.x += s.v * step;
  return s.x;
}

type PointerLike = { pointerType: string; clientX: number; clientY: number; currentTarget: EventTarget & HTMLElement };

/** Item magnético: grava a posição do cursor (-0.5…0.5) em --mx/--my; o CSS faz o resto. */
export function magnet(event: PointerLike) {
  if (event.pointerType !== "mouse") return;
  const target = event.currentTarget;
  const rect = target.getBoundingClientRect();
  target.style.setProperty("--mx", ((event.clientX - rect.left) / rect.width - 0.5).toFixed(3));
  target.style.setProperty("--my", ((event.clientY - rect.top) / rect.height - 0.5).toFixed(3));
}

export function unmagnet(event: { currentTarget: EventTarget & HTMLElement }) {
  event.currentTarget.style.removeProperty("--mx");
  event.currentTarget.style.removeProperty("--my");
}

export function easeInOutCubic(t: number) {
  const p = Math.max(0, Math.min(1, t));
  return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
}
