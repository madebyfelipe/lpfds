import { ringSource } from './design-images.js'

export function mediaThumbnail(item) {
  if (item.project) return ringSource(item)
  if (item.section === 'albums') return item.image.replace(/\.png$/, '-384.webp')
  return item.image
}
