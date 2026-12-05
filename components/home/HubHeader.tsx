import type { MouseEventHandler, ReactNode } from "react";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { CAL_URL } from "@/lib/site";

export function HubHeader({ brand, onHome }: { brand: ReactNode; onHome?: MouseEventHandler<HTMLAnchorElement> }) {
  return (
    <header className="hub__top">
      <a href="/" className="hub__logo" aria-label="Made by Felipe — início" onClick={onHome}>{brand}</a>
      <div className="hub__tools">
        <a className="hub__cal label" href={CAL_URL} target="_blank" rel="noopener noreferrer">
          Conversar por 15 minutos<span className="sr-only"> (abre em nova aba)</span>
        </a>
        <ThemeToggle />
      </div>
    </header>
  );
}
