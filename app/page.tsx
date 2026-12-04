import Image from "next/image";
import Link from "next/link";
import type { Viewport } from "next";
import { Hub } from "@/components/home/Hub";
import { Arrow } from "@/components/site/MButton";
import { PFL, UI, fmt } from "@/lib/i18n";
import { getImageSize } from "@/lib/image-size";
import { projects } from "@/lib/portfolio";
import { CAL_URL, EMAIL, SOCIAL, projectCover } from "@/lib/site";
import "@/components/home/home-b.css";

export const viewport: Viewport = { themeColor: "#eef0f8", colorScheme: "light" };

/**
 * Home versão B: hub Y2K com marca MBF própria e,
 * abaixo, as seções para onde cada item leva. Todo texto de seção vem do
 * portfólio ou do site antigo; o que falta está marcado com TODO(copy).
 */
export default function HomePage() {
  const foto = getImageSize("/eu.jpg");
  const novaAba = UI.pt.novaAba;

  return (
    <div className="home-b">
      <a className="skip-link" href="#conteudo">
        {UI.pt.pular}
      </a>
      <Hub />

      <main id="conteudo" tabIndex={-1}>
        <section id="portfolio" className="home-section" aria-labelledby="portfolio-title" tabIndex={-1}>
          <div className="home-section__head">
            <h2 id="portfolio-title" className="home-section__title">
              {PFL.pt.titulo}
            </h2>
            <p className="label home-section__meta">
              {fmt(PFL.pt.contador, { n: projects.length })}
            </p>
          </div>
          <ul className="row-list">
            {projects.map((project) => {
              const cover = projectCover(project);
              const size = getImageSize(cover);
              return (
                <li key={project.slug}>
                  <Link href={`/portfolio/${project.slug}`} className="row">
                    <span className="row__thumb">
                      <Image src={cover} alt="" width={size.width} height={size.height} sizes="96px" />
                    </span>
                    <span className="row__title">{project.client}</span>
                    <span className="row__meta label">{project.category}</span>
                    <Arrow className="row__arrow" />
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="home-section__foot">
            <Link href="/portfolio" className="btn">
              {PFL.pt.todos}
              <Arrow className="btn__arrow" />
            </Link>
          </div>
        </section>

        <section id="sobre" className="home-section home-section--split" aria-labelledby="sobre-title" tabIndex={-1}>
          <div className="home-section__head">
            <h2 id="sobre-title" className="home-section__title">
              Sobre
            </h2>
          </div>
          <div className="about">
            <figure className="about__photo">
              <Image
                src="/eu.jpg"
                alt="Felipe trabalhando no notebook, sentado em frente a uma estante de livros"
                width={foto.width}
                height={foto.height}
                sizes="(max-width: 860px) 100vw, 40vw"
              />
            </figure>
            <div className="about__text">
              {/* TODO(copy): texto do "Sobre" provisório e neutro; o Felipe escreve/aprova. */}
              <p className="about__lead">Made by Felipe é o estúdio de design e direção de arte de Felipe.</p>
              <p className="label about__place">Sorocaba (SP), Brasil</p>
            </div>
          </div>
        </section>

        <section id="contato" className="home-section" aria-labelledby="contato-title" tabIndex={-1}>
          <div className="home-section__head">
            <h2 id="contato-title" className="home-section__title">
              Contato
            </h2>
          </div>
          <ul className="row-list">
            <li>
              <a href={CAL_URL} target="_blank" rel="noopener noreferrer" className="row row--contact">
                <span className="row__title">{UI.pt.conversar15}</span>
                <span className="row__meta label">cal.com</span>
                <Arrow className="row__arrow" />
                <span className="sr-only">{novaAba}</span>
              </a>
            </li>
            <li>
              <a href={`mailto:${EMAIL}`} className="row row--contact">
                <span className="row__title">{EMAIL}</span>
                <span className="row__meta label">E-mail</span>
                <Arrow className="row__arrow" />
              </a>
            </li>
            {SOCIAL.map((item) => (
              <li key={item.href}>
                <a href={item.href} target="_blank" rel="noopener noreferrer" className="row row--contact">
                  <span className="row__title">{item.label}</span>
                  <span className="row__meta label">{item.href.replace(/^https:\/\/(www\.)?/, "")}</span>
                  <Arrow className="row__arrow" />
                  <span className="sr-only">{novaAba}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
        <section id="servicos" className="home-section" aria-labelledby="servicos-title" tabIndex={-1}>
          <div className="home-section__head">
            {/* TODO(copy): validar a apresentação de serviços; categorias reais do portfólio. */}
            <h2 id="servicos-title" className="home-section__title">Serviços</h2>
          </div>
          <ul className="row-list">
            {Array.from(new Set(projects.map((project) => project.category))).map((category) => (
              <li key={category}>
                <Link href="/portfolio" className="row row--contact">
                  <span className="row__title">{category}</span>
                  <Arrow className="row__arrow" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="home-b__footer">
        <a href="/" aria-label="Made by Felipe — início">
          <img src="/home/mbf-emblem.svg" alt="Made by Felipe" width="360" height="170" />
        </a>
        <p>© {new Date().getFullYear()} Made by Felipe</p>
        <p>Sorocaba (SP), Brasil</p>
      </footer>
    </div>
  );
}
