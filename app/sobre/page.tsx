import type { Metadata } from "next";
import { About } from "@/components/about/About";
import { aboutCopy } from "@/components/about/about-data";
import { getImageSize } from "@/lib/image-size";
import { projects } from "@/lib/portfolio";
import "@/components/about/about.css";

// TODO(copy): metadata provisória, alinhada à direção de arte da home.
export const metadata: Metadata = {
  title: "Sobre — Made by Felipe",
  description: "Felipe: design, direção de arte e processo criativo.",
  alternates: { canonical: "/sobre" },
  openGraph: { title: "Sobre — Made by Felipe", description: "Design e direção de arte por Felipe.", url: "/sobre" }
};

export default function AboutPage() {
  // Foto real do Felipe; nada de avatar gerado por IA.
  return <About photo="/avatar-foto.jpg" photoSize={getImageSize("/avatar-foto.jpg")} copy={aboutCopy([...new Set(projects.map((project) => project.category))])} />;
}
