import type { Project } from "@/lib/portfolio";

/**
 * Dados de contato e redes do site novo. Links copiados do site antigo
 * (backup/site-antigo-2026-12-04: lib/institucional.ts, lib/legal.ts e
 * components/ScheduleLink.tsx) — nenhum endereço novo foi inventado.
 */
export const SITE_URL = "https://www.madebyfelipe.com.br";
export const CAL_URL = "https://cal.com/madebyfelipe/15min";
export const EMAIL = "alo@madebyfelipe.com.br";

export const SOCIAL = [
  { label: "Instagram", href: "https://instagram.com/madebyfelipe.com.br" },
  { label: "LinkedIn", href: "https://linkedin.com/in/madebyfelipe" },
  { label: "Behance", href: "https://behance.net/madebyfelipe" },
  { label: "TikTok", href: "https://www.tiktok.com/@madebyfelipe" }
] as const;

/** Imagem de capa do projeto: miniatura, senão hero, senão capa. */
export function projectCover(project: Project): string {
  return project.images.thumb ?? project.images.hero ?? project.images.cover;
}
