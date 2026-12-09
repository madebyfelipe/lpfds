"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IDIOMAS, UI, gravarIdioma, localeDoPath, rotaEquivalente } from "@/lib/i18n";

/** Seletor PT | EN da nav (só nas páginas que existem nos dois idiomas). */
export function LangSwitch() {
  const pathname = usePathname() ?? "/";
  const atual = localeDoPath(pathname);

  return (
    <nav className="lang-switch label" aria-label={UI[atual].idioma}>
      {IDIOMAS.map((o) => (
        <Link
          key={o.locale}
          href={rotaEquivalente(pathname, o.locale)}
          hrefLang={o.lang}
          lang={o.lang}
          className="lang-switch__opt"
          aria-current={o.locale === atual ? "true" : undefined}
          aria-label={`${o.sigla}, ${o.nome}`}
          onClick={() => gravarIdioma(o.locale)}
        >
          {o.sigla}
        </Link>
      ))}
    </nav>
  );
}
