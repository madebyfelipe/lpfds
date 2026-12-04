import Image from "next/image";
import Link from "next/link";
import { Hub } from "@/components/home/Hub";
import { Y2K_SERVICES, type PortfolioPreview } from "@/components/home/y2k-data";
import { PFL, UI, fmt } from "@/lib/i18n";
import { getImageSize } from "@/lib/image-size";
import { projects } from "@/lib/portfolio";
import { CAL_URL, EMAIL, SOCIAL, projectCover } from "@/lib/site";
import "./home-y2k.css";

/**
 * Home Alternativa Y2K (Versão C) — Quarto/Mesa 2002 em 3D + Mini-OS no CRT
 * e seções acessíveis em HTML logo abaixo com links reais para /portfolio.
 * Todo texto provisório está marcado com TODO(copy); sem preço, sem depoimento,
 * sem número inventado e sem imagem de IA no portfólio.
 */
export default function HomePage() {
  const foto = getImageSize("/eu.jpg");
  const novaAba = UI.pt.novaAba;

  const previews: PortfolioPreview[] = projects.map((project) => {
    const cover = projectCover(project);
    const size = getImageSize(cover);
    return {
      slug: project.slug,
      client: project.client,
      category: project.category,
      tagline: project.tagline,
      cover,
      coverWidth: size.width,
      coverHeight: size.height
    };
  });

  return (
    <div className="y2k-home">
      <a className="skip-link" href="#conteudo">
        {UI.pt.pular}
      </a>

      <Hub projects={previews} />

      <main id="conteudo" className="y2k-main">
        {/* PORTFÓLIO — linka diretamente para o portfólio real em /portfolio */}
        <section id="portfolio" className="y2k-section" aria-labelledby="portfolio-title">
          <div className="y2k-section__head">
            <div>
              <p className="y2k-pixel y2k-section__kicker">
                <span aria-hidden="true">✦</span> C:\MBF\PORTFOLIO · {fmt(PFL.pt.contador, { n: projects.length })}
              </p>
              <h2 id="portfolio-title" className="y2k-chrome-h2">
                {PFL.pt.titulo}
              </h2>
            </div>
            <Link href="/portfolio" className="y2k-bevel-pill y2k-bevel-pill--primary">
              {PFL.pt.todos} ↗
            </Link>
          </div>

          <ul className="y2k-project-grid">
            {previews.map((project) => (
              <li key={project.slug}>
                <Link href={`/portfolio/${project.slug}`} className="y2k-project-card">
                  <div className="y2k-project-card__bar">
                    <span className="y2k-pixel">{project.category}</span>
                    <span className="y2k-project-card__dots" aria-hidden="true">
                      ● ○
                    </span>
                  </div>
                  <div className="y2k-project-card__media">
                    <Image
                      src={project.cover}
                      alt={`Capa do projeto ${project.client}`}
                      width={project.coverWidth}
                      height={project.coverHeight}
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    />
                  </div>
                  <div className="y2k-project-card__body">
                    <h3 className="y2k-project-card__title">{project.client}</h3>
                    <p className="y2k-project-card__tag">{project.tagline}</p>
                    <span className="y2k-project-card__cta y2k-pixel">Abrir case →</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* SERVIÇOS — disciplinas reais alinhadas às categorias do portfólio */}
        <section id="servicos" className="y2k-section" aria-labelledby="servicos-title">
          <div className="y2k-section__head">
            <div>
              <p className="y2k-pixel y2k-section__kicker">
                <span aria-hidden="true">✦</span> C:\MBF\SERVICOS.SYS · CONSOLE &amp; GAME BOY
              </p>
              <h2 id="servicos-title" className="y2k-chrome-h2">
                Serviços
              </h2>
            </div>
          </div>

          {/* TODO(copy): títulos e descrições provisórias de serviços aguardando aprovação do Felipe. */}
          <ul className="y2k-services-grid">
            {Y2K_SERVICES.map((srv) => (
              <li key={srv.code} className="y2k-glass-card">
                <div className="y2k-glass-card__top">
                  <span className="y2k-pixel y2k-code-chip">{srv.code}</span>
                  <span className="y2k-pixel y2k-cat-chip">{srv.category}</span>
                </div>
                <h3 className="y2k-glass-card__title">{srv.title}</h3>
                <p className="y2k-glass-card__text">{srv.summary}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* SOBRE */}
        <section id="sobre" className="y2k-section" aria-labelledby="sobre-title">
          <div className="y2k-section__head">
            <div>
              <p className="y2k-pixel y2k-section__kicker">
                <span aria-hidden="true">✦</span> C:\MBF\SOBRE.TXT · TORRE ICE BLUE
              </p>
              <h2 id="sobre-title" className="y2k-chrome-h2">
                Sobre
              </h2>
            </div>
          </div>

          <div className="y2k-about-panel">
            <figure className="y2k-about-panel__photo">
              <div className="y2k-project-card__bar">
                <span className="y2k-pixel">FELIPE.JPG</span>
                <span aria-hidden="true">✦</span>
              </div>
              <Image
                src="/eu.jpg"
                alt="Felipe trabalhando no notebook, sentado em frente a uma estante de livros"
                width={foto.width}
                height={foto.height}
                sizes="(max-width: 860px) 100vw, 42vw"
              />
            </figure>
            <div className="y2k-about-panel__copy">
              {/* TODO(copy): texto do "Sobre" provisório e neutro; o Felipe escreve/aprova. */}
              <p className="y2k-about-panel__lead">
                Made by Felipe é o estúdio de design e direção de arte de Felipe.
              </p>
              {/* TODO(copy): parágrafo complementar provisório e neutro; o Felipe aprova. */}
              <p className="y2k-about-panel__body">
                Projetos de identidade visual, sites, conteúdo e produtos digitais construídos com rigor
                estético, direção clara e foco no que faz cada marca ser reconhecida.
              </p>
              <p className="y2k-pixel y2k-about-panel__place">SOROCABA (SP), BRASIL</p>
              <div className="y2k-about-panel__actions">
                <Link href="/portfolio" className="y2k-bevel-pill y2k-bevel-pill--primary">
                  Explorar portfólio ↗
                </Link>
                <a href={CAL_URL} target="_blank" rel="noopener noreferrer" className="y2k-bevel-pill">
                  {UI.pt.conversar15} ↗
                  <span className="sr-only">{novaAba}</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* CONTATO */}
        <section id="contato" className="y2k-section" aria-labelledby="contato-title">
          <div className="y2k-section__head">
            <div>
              <p className="y2k-pixel y2k-section__kicker">
                <span aria-hidden="true">✦</span> C:\MBF\CONTATO.COM · CELULAR 2002
              </p>
              <h2 id="contato-title" className="y2k-chrome-h2">
                Contato
              </h2>
            </div>
          </div>

          <ul className="y2k-contact-list">
            <li>
              <a href={CAL_URL} target="_blank" rel="noopener noreferrer" className="y2k-contact-row y2k-contact-row--primary">
                <span className="y2k-contact-row__title">{UI.pt.conversar15}</span>
                <span className="y2k-pixel">CAL.COM ↗</span>
                <span className="sr-only">{novaAba}</span>
              </a>
            </li>
            <li>
              <a href={`mailto:${EMAIL}`} className="y2k-contact-row">
                <span className="y2k-contact-row__title">{EMAIL}</span>
                <span className="y2k-pixel">E-MAIL →</span>
              </a>
            </li>
            {SOCIAL.map((item) => (
              <li key={item.href}>
                <a href={item.href} target="_blank" rel="noopener noreferrer" className="y2k-contact-row">
                  <span className="y2k-contact-row__title">{item.label}</span>
                  <span className="y2k-pixel">{item.href.replace(/^https:\/\/(www\.)?/, "")} ↗</span>
                  <span className="sr-only">{novaAba}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="y2k-footer">
        <div className="y2k-footer__inner">
          <div className="y2k-footer__brand">
            <img
              src="/logos/mbf-azul-2-trim.png"
              alt="Made by Felipe"
              width={142}
              height={68}
              className="y2k-footer__logo y2k-footer__logo--aqua"
            />
            <img
              src="/logos/mbf-vermelho-2-trim.png"
              alt="Made by Felipe"
              width={142}
              height={74}
              className="y2k-footer__logo y2k-footer__logo--ruby"
            />
            <p className="y2k-pixel">MBF-OS 2002 · DESIGN &amp; DIREÇÃO DE ARTE</p>
          </div>
          <nav className="y2k-footer__nav" aria-label="Navegação do rodapé">
            <Link href="/portfolio">Portfólio</Link>
            <a href="#servicos">Serviços</a>
            <a href="#sobre">Sobre</a>
            <a href="#contato">Contato</a>
          </nav>
        </div>
        <div className="y2k-footer__bottom y2k-pixel">
          <span>© {new Date().getFullYear()} MADE BY FELIPE</span>
          <span>SOROCABA (SP), BRASIL · DICA: ↑↑↓↓←→←→BA</span>
        </div>
      </footer>
    </div>
  );
}
