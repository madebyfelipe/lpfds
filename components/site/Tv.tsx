"use client";

import { useEffect } from "react";
import { ENTRY } from "@/components/home/hub-data";
import { ENTER_KEY, FADE_DURATION, RETURN_KEY, TV_OFF_DURATION } from "@/components/home/motion";

/** Duração total da TV ligando (globals.css, html[data-enter="tv"]). */
const TV_ON_TOTAL = 1800;
const RETURN_TOTAL = 1000;

/** Aparelho da home de onde cada rota "saiu": a câmera volta recuando dele. */
export function deviceFor(path: string) {
  if (path.startsWith("/sobre")) return ENTRY.sobre ?? null;
  if (path.startsWith("/portfolio") || path.startsWith("/en/portfolio")) return ENTRY.portfolio ?? null;
  return null;
}

/** Liga a TV de novo na própria página (seção âncora da home). */
export function playTvOn() {
  const root = document.documentElement;
  delete root.dataset.enter;
  void root.offsetWidth; // reinicia as animações CSS
  root.dataset.enter = "tv";
  window.setTimeout(() => { if (root.dataset.enter === "tv") delete root.dataset.enter; }, TV_ON_TOTAL);
}

/**
 * Camada da TV (ligar, desligar, voltar do preto) e o desligar ao sair de uma seção
 * para a home. Links continuam <a href> reais: só o clique simples é adiado.
 */
export function Tv() {
  useEffect(() => {
    const root = document.documentElement;
    const arrival = root.dataset.enter;
    const clear = arrival ? window.setTimeout(() => { if (root.dataset.enter === arrival) delete root.dataset.enter; },
      arrival === "tv" ? TV_ON_TOTAL : RETURN_TOTAL) : 0;
    let timer = 0;
    const click = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin || url.pathname !== "/" || location.pathname === "/") return;
      // Antes do roteador do Next: a home abre inteira, lendo a volta no sessionStorage.
      event.preventDefault();
      event.stopPropagation();
      if (root.dataset.leave) return;
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      try {
        sessionStorage.setItem(ENTER_KEY, reduced ? "fade" : "return");
        const device = deviceFor(location.pathname);
        if (!reduced && device) sessionStorage.setItem(RETURN_KEY, device);
      } catch { /* sem sessionStorage a home só entra normal. */ }
      root.dataset.leave = reduced ? "fade" : "tv";
      timer = window.setTimeout(() => location.assign(url.href), reduced ? FADE_DURATION : TV_OFF_DURATION);
    };
    // bfcache: a página volta com a TV desligada; acende de novo.
    const restore = (event: PageTransitionEvent) => { if (event.persisted) delete root.dataset.leave; };
    document.addEventListener("click", click, true);
    window.addEventListener("pageshow", restore);
    return () => {
      window.clearTimeout(clear);
      window.clearTimeout(timer);
      document.removeEventListener("click", click, true);
      window.removeEventListener("pageshow", restore);
    };
  }, []);
  return (
    <div className="tv" aria-hidden="true">
      <i className="tv__half tv__half--top" />
      <i className="tv__half tv__half--bottom" />
      <i className="tv__beam" />
      <i className="tv__dot" />
      <i className="tv__scan" />
      <i className="tv__bloom" />
    </div>
  );
}
