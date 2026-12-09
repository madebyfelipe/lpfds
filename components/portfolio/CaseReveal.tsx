"use client";

import { useEffect } from "react";

/**
 * Entrada das dobras do case (.sr / .sr-left / .sr-right), como o
 * ScrollRevealInit do site antigo, sem gsap: um IntersectionObserver marca
 * cada bloco uma vez e o CSS faz o movimento. Sem JS ou com reduced-motion
 * nada é escondido.
 */
export function CaseReveal() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".case");
    if (!root || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-shown", "");
          io.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -10% 0px" }
    );
    root.querySelectorAll(".sr, .sr-left, .sr-right").forEach((el) => io.observe(el));
    root.setAttribute("data-reveal", "");
    return () => io.disconnect();
  }, []);

  return null;
}
