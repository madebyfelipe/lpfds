/**
 * Miolo do botão `.mbtn` (gaveta do portfólio): texto que sobe no hover e
 * seta que sai pela diagonal enquanto outra entra. Quem decide a tag é o pai.
 * Mesmo markup do site antigo, porque a CSS do portfólio depende dele.
 */
export function MButtonInner({ children }: { children: React.ReactNode }) {
  return (
    <>
      <span className="mbtn__text-wrap">
        <span className="mbtn__text">{children}</span>
      </span>
      <span className="mbtn__aside" aria-hidden="true">
        <span className="mbtn__aside-bg" />
        <Arrow className="mbtn__arrow" />
        <Arrow className="mbtn__arrow mbtn__arrow--in" />
      </span>
    </>
  );
}

export function Arrow({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" focusable="false" aria-hidden="true">
      <path d="M4.5 11.5l7-7M5.5 4.5h6v6" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}
