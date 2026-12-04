import type { Viewport } from "next";
import Link from "next/link";
import { Hub } from "@/components/home/Hub";
import { projects } from "@/lib/portfolio";
import { EMAIL, projectCover } from "@/lib/site";
import "@/components/home/home-psx.css";

export const viewport: Viewport = { themeColor: "#c4b3e1", colorScheme: "light" };

export default function HomePage() {
  return (
    <div className="home-psx">
      <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
      <main id="conteudo" tabIndex={-1}>
        <Hub />
        <section id="portfolio" className="psx-section psx-section--portfolio" aria-labelledby="portfolio-title" tabIndex={-1}>
          <div className="psx-section__heading">
            <h2 id="portfolio-title">Projetos selecionados</h2>
            <Link href="/portfolio" className="psx-text-link">Ver portfólio <span aria-hidden="true">↗</span></Link>
          </div>
          <ul className="psx-projects">
            {projects.slice(0, 3).map((project) => (
              <li key={project.slug}>
                <Link href={`/portfolio/${project.slug}`} className="psx-project">
                  <img src={projectCover(project)} alt="" width="600" height="400" loading="lazy" />
                  <span>{project.client}<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 16 16 4M4 4h12v12" /></svg></span>
                </Link>
              </li>
            ))}
          </ul>
          {/* TODO(copy): apresentação provisória dos projetos selecionados. */}
          <p className="psx-section__intro">Uma seleção do meu trabalho em design.</p>
        </section>
        <section id="sobre" className="psx-section" aria-labelledby="sobre-title" tabIndex={-1}>
          <h2 id="sobre-title">Sobre</h2>
          {/* TODO(copy): texto curto provisório; aguardando apresentação aprovada. */}
          <p>Sou Felipe. Trabalho com design e desenvolvimento de sites.</p>
        </section>
        <section id="contato" className="psx-section" aria-labelledby="contato-title" tabIndex={-1}>
          <h2 id="contato-title">Contato</h2>
          {/* TODO(copy): convite provisório para iniciar uma conversa. */}
          <p>Vamos conversar sobre seu próximo projeto?</p>
          <a className="psx-text-link" href={`mailto:${EMAIL}`}>{EMAIL}</a>
        </section>
        <section id="servicos" className="psx-section" aria-labelledby="servicos-title" tabIndex={-1}>
          <h2 id="servicos-title">Serviços</h2>
          {/* TODO(copy): descrição provisória; escopo a confirmar. */}
          <p>Design e desenvolvimento para dar forma ao seu próximo site.</p>
          <Link href="/portfolio" className="psx-text-link">Conhecer o trabalho <span aria-hidden="true">↗</span></Link>
        </section>
      </main>
      <footer className="psx-footer">Made by Felipe</footer>
    </div>
  );
}
