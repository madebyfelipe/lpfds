"use client";

import { UI, type Locale } from "@/lib/i18n";

/**
 * Alterna claro/escuro trocando `data-theme` no <html> (o layout aplica a
 * escolha salva antes da pintura). O ícone é decidido pela CSS, então o HTML
 * do servidor e o do cliente são iguais.
 */
export function ThemeToggle({ locale = "pt" }: { locale?: Locale }) {
  function alternar() {
    const root = document.documentElement;
    const proximo = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = proximo;
    try {
      localStorage.setItem("mbf-theme", proximo);
    } catch {
      // Sem storage (modo privado): a troca vale só para esta visita.
    }
    window.dispatchEvent(new Event("mbf-theme"));
  }

  return (
    <button type="button" className="icon-btn theme-toggle" onClick={alternar} aria-label={UI[locale].tema}>
      <svg className="theme-toggle__moon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
      <svg className="theme-toggle__sun" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}
