import { gallerySource } from './design-images.js'
import { lazyRoute } from './route-loader.js'

export const [ProjectPage, prefetchProjectModule] = lazyRoute(() => import('./ProjectPage.jsx'))

const prefetched = new Set()
export const onIntent = (prefetch) => ({
  onPointerEnter: prefetch,
  onFocus: prefetch,
  onPointerDown: (event) => { if (event.pointerType === 'touch') prefetch() },
})

export function projectIntent(item) {
  if (!item?.project) return
  return onIntent(() => {
    const first = item.project.gallery[0]
    if (!first || prefetched.has(first.src)) return
    prefetched.add(first.src)
    prefetchProjectModule()
    const { srcSet, sizes } = gallerySource(first)
    const preload = document.createElement('link')
    preload.rel = 'preload'
    preload.as = 'image'
    preload.imageSrcset = srcSet
    preload.imageSizes = sizes
    preload.fetchPriority = 'high'
    preload.addEventListener('error', () => { prefetched.delete(first.src); preload.remove() }, { once: true })
    document.head.append(preload)
  })
}
