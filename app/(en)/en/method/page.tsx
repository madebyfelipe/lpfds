import type { Metadata } from "next";
import Image from "next/image";
import { alternatesDe } from "@/lib/i18n";
import { OG_IMAGE } from "@/lib/site";
import { ScheduleLink } from "@/components/ScheduleLink";
import { MButtonInner } from "@/components/institucional/home/MButton";
import { MetodologiaFlow } from "@/components/institucional/MetodoDiagrams";
import { MetodoMotion, PixelIcon } from "@/components/institucional/MetodoMotion";
import { positioningEn, processEn } from "@/lib/institucional-en";
import "../../../(institucional)/metodologia/metodologia.css";

const title = "The PSIQUE Brand Method for Therapy Practices | Made by Felipe";
const description =
  "How we build a therapy practice's brand: the PSIQUE method turns your practice into positioning, visual identity and brand voice — eight steps, two stages, delivered within 30 days.";

export const metadata: Metadata = {
  title,
  description,
  alternates: alternatesDe("/metodologia", "en"),
  openGraph: {
    title,
    description,
    url: "/en/method",
    siteName: "Made by Felipe",
    images: [OG_IMAGE],
    locale: "en_US",
    alternateLocale: ["pt_BR"],
    type: "article"
  }
};

// Letras que passam no rolo antes de parar na letra da área (decorativo).
const REEL = "BRANDMKTGVXZ";
const reelFor = (letter: string, i: number) =>
  Array.from({ length: 7 }, (_, k) => REEL[(k * 5 + i * 3) % REEL.length]).filter((c) => c !== letter);

const steps = processEn.flatMap((etapa) => etapa.steps);

/**
 * /en/method no formato da página "About" do shortscut.com (pedido do
 * Felipe, nov/2026: "método assim, animado inteirinho"), com o conteúdo do
 * método: frase de abertura gigante com ícones de pontos, dois textos em
 * colunas, janela 16:9 com o diagrama, as seis áreas com letras em rolo,
 * os oito passos em tipo grande numa faixa cinza e a régua + chamada final.
 * Toda a animação mora em MetodoMotion (GSAP); sem JS ou com movimento
 * reduzido, tudo aparece parado no lugar.
 */
export default function MethodEn() {
  return (
    <main id="conteudo" className="mtd">
      <MetodoMotion />

      {/* 1 — Abertura */}
      <section className="mtd-hero">
        <h1 className="mtd-hero__title" data-mtd-split>
          The <span className="mtd-red">PSIQUE method</span> starts from a simple idea{" "}
          <PixelIcon shape="eye" /> Branding is translation <PixelIcon shape="grid" /> not invention.
        </h1>

        <div className="mtd-hero__cols">
          <p className="mtd-hero__col" data-mtd-rise>
            Your practice's brand isn't made up — it's translated from six areas we explore until we find what
            only exists in you.
          </p>
          <p className="mtd-hero__col" data-mtd-rise>
            Your positioning comes from the overlap of six areas. From it comes your identity — visual and verbal — and,
            finally, every touchpoint where your brand shows up.
          </p>
        </div>

        {/* 2 — Janela 16:9 com o diagrama (no lugar do vídeo da referência) */}
        <figure className="mtd-media" data-mtd-media>
          <figcaption className="mtd-media__bar">metodologia-psique.svg</figcaption>
          <div className="mtd-media__screen">
            <MetodologiaFlow locale="en" />
          </div>
          <div className="mtd-media__foot">
            <PixelIcon shape="wave" />
            <p className="mtd-media__label">
              Strategy → identity → communication.
              <br />
              São Paulo, Brazil
            </p>
            <p className="mtd-media__meta mmono">
              <span className="mtd-media__pill">Timeline</span> up to 30 days
            </p>
          </div>
        </figure>
      </section>

      {/* 3 — As seis áreas: letras em rolo (no lugar dos números da referência) */}
      <section className="mtd-facts" aria-labelledby="mtd-facts-title">
        <h2 id="mtd-facts-title" className="mtd-facts__label">
          Positioning:
        </h2>
        <ul className="mtd-facts__list">
          {positioningEn.map((area, i) => (
            <li key={area.letter} className="mtd-fact" data-mtd-fact>
              <span className="mtd-reel" aria-hidden="true">
                <span className="mtd-reel__strip" style={{ "--n": reelFor(area.letter, i).length } as React.CSSProperties}>
                  {reelFor(area.letter, i).map((c, k) => (
                    <span key={k}>{c}</span>
                  ))}
                  <span>{area.letter}</span>
                </span>
              </span>
              <div className="mtd-fact__body">
                <h3 className="mtd-fact__title">{area.title}</h3>
                <p className="mtd-fact__copy">{area.copy}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* 4 — Os oito passos em tipo grande (no lugar da lista de clientes) */}
      <section className="mtd-steps" aria-labelledby="mtd-steps-title">
        <h2 id="mtd-steps-title" className="mtd-pill mmono">
          The process • eight steps
        </h2>
        <ol className="mtd-steps__list">
          {steps.map((step) => (
            <li key={step.num} className="mtd-step" data-mtd-step>
              <h3 className="mtd-step__name">
                <span className="mtd-step__num mmono">{step.num}</span>
                <span className="mtd-step__text">{step.title}</span>
              </h3>
              <p className="mtd-step__copy">{step.copy}</p>
            </li>
          ))}
        </ol>
        <p className="mtd-steps__note" data-mtd-rise>
          Two stages — strategy and identity — broken into four phases: gathering, exploring, creating and defining.
          The immersion is two online sessions, in English, with Felipe. Everything presented within 30 days, website
          included.
        </p>
      </section>

      {/* 5 — Régua + chamada final */}
      <section className="mtd-cta" aria-labelledby="mtd-cta-title">
        <div className="mtd-ruler" aria-hidden="true">
          <div className="mtd-ruler__track" data-mtd-ruler>
            {steps.map((step) => (
              <span key={step.num} className="mtd-ruler__mark">
                <span className="mtd-ruler__ticks" />
                <span className="mtd-ruler__label mmono">{step.num}</span>
              </span>
            ))}
          </div>
        </div>
        <div className="mtd-cta__grid" aria-hidden="true" />

        <h2 id="mtd-cta-title" className="mtd-cta__title">
          <span className="mtd-cta__line" data-mtd-line>
            Let&apos;s translate
          </span>
          <span className="mtd-cta__line" data-mtd-line>
            your practice
          </span>
          <span className="mtd-cta__photo" data-mtd-photo aria-hidden="true">
            <Image src="/institucional/home/hero-figma.jpg" alt="" fill sizes="(max-width: 767px) 80vw, 460px" />
          </span>
          <span className="mtd-cta__line" data-mtd-line>
            into a <span className="mtd-red">brand</span>
          </span>
        </h2>
        <div className="mtd-cta__action" data-mtd-rise>
          <ScheduleLink className="mbtn">
            <MButtonInner>Book a 15-minute call</MButtonInner>
          </ScheduleLink>
        </div>
      </section>
    </main>
  );
}
