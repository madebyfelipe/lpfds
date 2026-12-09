import { getImageSize } from "@/lib/image-size";

/**
 * Logo da Made by Felipe. As duas versões vão no HTML e a CSS mostra a do
 * tema atual (.logo-light / .logo-dark em globals.css): sem piscar na troca.
 */
export function Logo({ height = 24 }: { height?: number }) {
  const { width: w, height: h } = getImageSize("/logo-black.png");
  const width = Math.round((w / h) * height);
  return (
    <>
      <img className="logo-light" src="/logo-black.png" alt="Made by Felipe" width={width} height={height} />
      <img className="logo-dark" src="/logo-white.png" alt="Made by Felipe" width={width} height={height} />
    </>
  );
}
