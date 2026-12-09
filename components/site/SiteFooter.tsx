import Link from "next/link";
import { UI, type Locale } from "@/lib/i18n";
import { CAL_URL, EMAIL, SOCIAL } from "@/lib/site";
import { Logo } from "./Logo";
import { NAV } from "./nav-items";

const TEXTO = {
  pt: { navegacao: "Navegação", contato: "Contato", redes: "Redes" },
  en: { navegacao: "Navigation", contato: "Contact", redes: "Social" }
} as const;

/**
 * Rodapé do site novo: marca, seções, contato (agenda + e-mail) e redes.
 * Links de contato e redes vêm do rodapé antigo (lib/site.ts).
 */
export function SiteFooter({ locale = "pt" }: { locale?: Locale }) {
  const t = TEXTO[locale];
  const novaAba = UI[locale].novaAba;
  return (
    <footer className="site-footer">
      <div className="site-footer__grid">
        <div className="site-footer__brand">
          <Link href="/" className="site-footer__logo" aria-label="Made by Felipe — início">
            <Logo height={28} />
          </Link>
        </div>
        <nav className="site-footer__col" aria-label={t.navegacao}>
          <p className="label">{t.navegacao}</p>
          <ul className="site-footer__list">
            {NAV[locale].map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="site-footer__link">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="site-footer__col">
          <p className="label">{t.contato}</p>
          <ul className="site-footer__list">
            <li>
              <a href={CAL_URL} target="_blank" rel="noopener noreferrer" className="site-footer__link">
                {UI[locale].conversar15}
                <span className="sr-only">{novaAba}</span>
              </a>
            </li>
            <li>
              <a href={`mailto:${EMAIL}`} className="site-footer__link">
                {EMAIL}
              </a>
            </li>
          </ul>
          <p className="label site-footer__sub">
            {t.redes}
          </p>
          <ul className="site-footer__list">
            {SOCIAL.map((item) => (
              <li key={item.href}>
                <a href={item.href} target="_blank" rel="noopener noreferrer" className="site-footer__link">
                  {item.label}
                  <span className="sr-only">{novaAba}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="site-footer__bottom label">
        <p>© {new Date().getFullYear()} Made by Felipe</p>
        <p>Sorocaba (SP), Brasil</p>
      </div>
    </footer>
  );
}
