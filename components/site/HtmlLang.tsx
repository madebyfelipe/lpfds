"use client";

import { useEffect } from "react";

/**
 * O <html> do layout raiz é pt-BR. As páginas em inglês acertam o idioma na
 * hidratação (navegação client-side) e devolvem ao sair.
 */
export function HtmlLang({ lang }: { lang: string }) {
  useEffect(() => {
    const anterior = document.documentElement.lang;
    document.documentElement.lang = lang;
    return () => {
      document.documentElement.lang = anterior;
    };
  }, [lang]);
  return null;
}
