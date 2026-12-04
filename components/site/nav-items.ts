import type { Locale } from "@/lib/i18n";

/**
 * Seções do site novo. A home é o hub (cena 3D + menu); as páginas internas
 * apontam para as mesmas seções. Rótulos em PT vêm do site antigo
 * ("Portfólio", "Contato"); "Sobre" é o nome da seção pedido no briefing.
 * TODO(copy): rótulos em inglês ("About") aguardando aprovação do Felipe.
 */
export const NAV = {
  pt: [
    { href: "/#portfolio", label: "Portfólio" },
    { href: "/#sobre", label: "Sobre" },
    { href: "/#contato", label: "Contato" }
  ],
  en: [
    { href: "/en/portfolio", label: "Work" },
    { href: "/#sobre", label: "About" },
    { href: "/#contato", label: "Contact" }
  ]
} as const satisfies Record<Locale, ReadonlyArray<{ href: string; label: string }>>;
