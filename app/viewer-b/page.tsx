import type { Metadata } from "next";
import { ViewerB, type ViewerItem } from "@/components/viewer-b/ViewerB";
import { getImageSize } from "@/lib/image-size";
import { projectCover } from "@/lib/institucional";
import { projects, type Project } from "@/lib/portfolio";
import "../institucional.css";
import "@/components/viewer-b/viewer-b.css";

// Protótipo de um segundo índice do portfólio (campo de capas explorável).
// Fora do sitemap, sem link de nenhuma outra página e noindex.
export const metadata: Metadata = {
  title: "Portfólio (viewer B) — Made by Felipe",
  robots: { index: false, follow: false }
};

// Mesmas peças da gaveta do /portfolio: galeria (até 12), ou detalhe + série,
// ou as capturas do site; sem nada disso, a capa.
function pieces(project: Project): string[] {
  const list =
    project.gallery ??
    (project.images.detail && project.images.series
      ? [project.images.detail, ...project.images.series]
      : project.website?.pages.map((page) => page.src) ?? []);
  return (list.length ? list : [projectCover(project)]).slice(0, 12);
}

export default function ViewerBPage() {
  const items: ViewerItem[] = projects.map((project) => {
    const cover = projectCover(project);
    return {
      slug: project.slug,
      client: project.client,
      category: project.category,
      tagline: project.tagline,
      cover: { src: cover, ...getImageSize(cover) },
      pieces: pieces(project).map((src) => ({ src, ...getImageSize(src) }))
    };
  });

  return (
    <main id="conteudo" className="inst vb">
      <ViewerB items={items} />
    </main>
  );
}
