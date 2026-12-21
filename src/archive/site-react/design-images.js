export const FRAME_SIZES = '(aspect-ratio <= 1) clamp(136px, 25dvh, 205px), clamp(240px, 40dvh, 360px)'
// moldura larga do viewer de Design (proporção real do print, até 560 px; celular em largura total)
export const WIDE_SIZES = '(aspect-ratio <= 1) calc(100vw - 40px), min(560px, 46vw)'
export const STRIP_SIZES = '(aspect-ratio <= 1) clamp(50px, calc(7.5dvh - 10px), 66px), clamp(54px, calc(10dvh - 10px), 90px)'
const COVER_WIDTHS = [128, 256, 384, 768, 1024, 1600]
const GALLERY_WIDTHS = [192, 384, 768]

const webp = (src, width) => src.replace(/\.jpg$/, `-${width}.webp`)
function responsive(src, width, candidates, sizes) {
  const widths = [...new Set(candidates.map((candidate) => Math.min(candidate, width)))]
  return {
    src: webp(src, widths[0]),
    srcSet: widths.map((value) => `${webp(src, value)} ${value}w`).join(', '),
    sizes,
  }
}

export const coverSource = (item, sizes) => responsive(item.image, item.project.w, COVER_WIDTHS, sizes)
export const ringSource = (item) => webp(item.image, Math.min(256, item.project.w))
export const gallerySource = (image) => responsive(image.src, image.w, GALLERY_WIDTHS, FRAME_SIZES)

// Imagem grande do case (hero, foto do "Sobre", grid da Apresentação): WebP da galeria até 768 px e o JPG original acima disso.
export function largeSource(image, sizes) {
  const { srcSet, src } = responsive(image.src, image.w, [384, 768], sizes)
  return { src, sizes, srcSet: image.w > 768 ? `${srcSet}, ${image.src} ${image.w}w` : srcSet }
}
