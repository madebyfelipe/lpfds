/**
 * Idiomas do site (PT na raiz, EN sob /en). No site novo (dez/2026) só o
 * portfólio tem versão em inglês; o resto do site leva para a home.
 *
 * Os rótulos do portfólio (PFL, CASO) vieram sem mudança do site antigo
 * (backup/site-antigo-2026-12-04:lib/i18n.ts). O texto dos cases em si fica
 * em lib/portfolio.ts e lib/portfolio-texto.ts.
 */

export type Locale = "pt" | "en";

/** Sigla, nome e hreflang de cada idioma, na ordem do seletor. */
export const IDIOMAS: ReadonlyArray<{
  locale: Locale;
  sigla: string;
  nome: string;
  lang: string;
}> = [
  { locale: "pt", sigla: "PT", nome: "Português", lang: "pt-BR" },
  { locale: "en", sigla: "EN", nome: "English", lang: "en" }
];

export const LOCALE_COOKIE = "mbf-lang";

/** Guarda a escolha de idioma por 12 meses. */
export function gravarIdioma(locale: Locale): void {
  const ano = 60 * 60 * 24 * 365;
  document.cookie = `${LOCALE_COOKIE}=${locale}; Max-Age=${ano}; Path=/; SameSite=Lax`;
}

/** Pares de páginas equivalentes: [português, inglês]. */
const PARES: ReadonlyArray<readonly [pt: string, en: string]> = [["/portfolio", "/en/portfolio"]];

export function localeDoPath(path: string): Locale {
  return path === "/en" || path.startsWith("/en/") ? "en" : "pt";
}

const semBarraFinal = (p: string) => (p.length > 1 ? p.replace(/\/+$/, "") : p);

/** Endereço equivalente no outro idioma (ou o portfólio dele, se não houver par). */
export function rotaEquivalente(path: string, alvo: Locale): string {
  const p = semBarraFinal(path.split(/[?#]/)[0] || "/");
  const atual = localeDoPath(p);
  if (atual === alvo) return p;
  const par = PARES.find(([pt, en]) => (atual === "pt" ? pt === p : en === p));
  if (par) return alvo === "en" ? par[1] : par[0];

  // Cases: /portfolio/<slug> ↔ /en/portfolio/<slug>.
  const caso = p.match(/^\/(?:en\/)?portfolio\/(.+)$/);
  if (caso) return `${alvo === "en" ? "/en/portfolio" : "/portfolio"}/${caso[1]}`;

  return alvo === "en" ? "/en/portfolio" : "/";
}

/** Textos da interface compartilhada (nav, rodapé, seletor de idioma). */
export const UI = {
  pt: {
    pular: "Pular para o conteúdo",
    navPrincipal: "Principal",
    conversar15: "Conversar por 15 minutos",
    tema: "Alternar entre modo claro e escuro",
    idioma: "Idioma do site",
    novaAba: " (abre em nova aba)"
  },
  en: {
    pular: "Skip to content",
    navPrincipal: "Main",
    conversar15: "Book a 15-minute call",
    tema: "Switch between light and dark mode",
    idioma: "Site language",
    novaAba: " (opens in a new tab)"
  }
} as const;

/** Troca `{chave}` pelo valor — rótulos com o nome do cliente no meio. */
export function fmt(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));
}

/**
 * Portfólio (carrossel e gaveta). O texto dos cases em si fica em
 * lib/portfolio-texto.ts — aqui só a interface em volta.
 */
export const PFL = {
  pt: {
    titulo: "Portfólio",
    contador: "({n})",
    contadorSr: ", {n} projetos",
    regiao: "Projetos",
    filtro: "Filtrar projetos por categoria",
    todos: "Todos os projetos",
    cursor: "Ver projeto",
    cartao: "{cliente}, {categoria}: ver projeto",
    aoVivo: "Projeto {n} de {total}: {cliente}",
    fechar: "Fechar",
    escopo: "Escopo",
    pecas: "Peças do projeto {cliente}",
    pecaAlt: "Peça {n} do projeto {cliente}",
    anterior: "Peça anterior",
    proxima: "Próxima peça",
    sobre: "Sobre o projeto",
    verCase: "Ver o case completo",
    acessarSite: "Acessar o site",
    acessarSiteAria: "Acessar o site de {cliente} (abre em nova aba)",
    novaAba: " (abre em nova aba)"
  },
  en: {
    titulo: "Work",
    contador: "({n})",
    contadorSr: ", {n} projects",
    regiao: "Projects",
    filtro: "Filter projects by category",
    todos: "All projects",
    cursor: "View project",
    cartao: "{cliente}, {categoria}: view project",
    aoVivo: "Project {n} of {total}: {cliente}",
    fechar: "Close",
    escopo: "Scope",
    pecas: "Pieces from {cliente}",
    pecaAlt: "Piece {n} from {cliente}",
    anterior: "Previous piece",
    proxima: "Next piece",
    sobre: "About the project",
    verCase: "View the full case",
    acessarSite: "Visit the site",
    acessarSiteAria: "Visit {cliente}'s site (opens in a new tab)",
    novaAba: " (opens in a new tab)"
  }
} as const;

/** Rótulos das páginas de case (/portfolio/<slug>). */
export const CASO = {
  pt: {
    naoEncontrado: "Projeto não encontrado | Portfólio — Made by Felipe",
    galeria: "Galeria",
    pecaGaleria: "{cliente} — peça {n}",
    ampliar: "Ampliar imagem: {alt}",
    fecharVisualizador: "Fechar visualizador",
    escopo: "Escopo",
    execucao: "Execução",
    sobre: "Sobre o projeto",
    bastidores: "Bastidores do projeto {cliente}",
    oSite: "O site, ao vivo",
    apresentacao: "Apresentação",
    apresentacaoPadrao: "O projeto completo, como foi entregue ao cliente.",
    proximo: "Próximo projeto",
    proximoAlt: "Próximo projeto: {cliente}",
    capa: "Capa do projeto {cliente}",
    apresentacaoCompleta: "Apresentação completa da marca {cliente}",
    expandir: "Ver apresentação completa",
    recolher: "Recolher apresentação",
    paginasDoSite: "Páginas do site {cliente}",
    rolarPagina: "{cliente} — página {pagina}. Role para percorrer a tela inteira.",
    captura: "Captura completa da página {pagina} do site da {cliente}",
    rolar: "Role para navegar pelo site ↓",
    abrirPagina: "Abrir a página {pagina} na janela acima"
  },
  en: {
    naoEncontrado: "Project not found | Work — Made by Felipe",
    galeria: "Gallery",
    pecaGaleria: "{cliente} — piece {n}",
    ampliar: "Enlarge image: {alt}",
    fecharVisualizador: "Close viewer",
    escopo: "Scope",
    execucao: "Execution",
    sobre: "About the project",
    bastidores: "Behind the scenes of {cliente}",
    oSite: "The live site",
    apresentacao: "Presentation",
    apresentacaoPadrao: "The full project, as delivered to the client.",
    proximo: "Next project",
    proximoAlt: "Next project: {cliente}",
    capa: "{cliente} project cover",
    apresentacaoCompleta: "{cliente} full brand presentation",
    expandir: "View the full presentation",
    recolher: "Collapse the presentation",
    paginasDoSite: "{cliente} site pages",
    rolarPagina: "{cliente} — {pagina} page. Scroll to go through the whole screen.",
    captura: "Full screenshot of the {pagina} page of {cliente}'s site",
    rolar: "Scroll to browse the site ↓",
    abrirPagina: "Open the {pagina} page in the window above"
  }
} as const;
