import type { Metadata } from "next";
import { About } from "@/components/about/About";
import { aboutCopy } from "@/components/about/about-data";
import { getImageSize } from "@/lib/image-size";
import "@/components/about/about.css";

// TODO(copy): metadata provisória, alinhada à direção de arte da home.
export const metadata: Metadata = {
  title: "Sobre — Felipe Silva",
  description: "Felipe Silva, designer digital e diretor de arte em Sorocaba (SP).",
  alternates: { canonical: "/sobre" },
  openGraph: { title: "Sobre — Felipe Silva", description: "Designer digital e diretor de arte.", url: "/sobre" }
};

export default function AboutPage() {
  // Foto real do Felipe; nada de avatar gerado por IA.
  return <About photo="/avatar-foto.jpg" photoSize={getImageSize("/avatar-foto.jpg")} copy={aboutCopy()} />;
}
