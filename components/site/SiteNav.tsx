import Link from "next/link";
import { UI, type Locale } from "@/lib/i18n";
import { LangSwitch } from "./LangSwitch";
import { Logo } from "./Logo";
import { NAV } from "./nav-items";
import { ThemeToggle } from "./ThemeToggle";

/**
 * Nav das páginas internas (portfólio e cases): logo de volta para a home,
 * as três seções, PT/EN e tema. Opaca e com filete, sem vidro.
 */
export function SiteNav({ locale = "pt", lang = true }: { locale?: Locale; lang?: boolean }) {
  return (
    <>
      <a className="skip-link" href="#conteudo">
        {UI[locale].pular}
      </a>
      <header className="site-nav">
        <Link href="/" className="site-nav__logo" aria-label="Made by Felipe — início">
          <Logo height={22} />
        </Link>
        <div className="site-nav__right">
          <nav aria-label={UI[locale].navPrincipal}>
            <ul className="site-nav__links label">
              {NAV[locale].map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="site-nav__link">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          {lang ? <LangSwitch /> : null}
          <ThemeToggle locale={locale} />
        </div>
      </header>
    </>
  );
}
