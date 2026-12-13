import { createElement, lazy, useRef } from 'react'
import { trackBusy } from './cursor.js'

export function lazyRoute(importModule) {
  let loaded
  let pending
  const load = () => pending ??= trackBusy(importModule()).then(({ default: Page }) => {
    loaded = Page
    return { default: Page }
  }, (error) => {
    pending = undefined
    throw error
  })
  const LazyPage = lazy(load)
  function Page(props) {
    const Target = useRef(loaded ?? LazyPage).current
    return createElement(Target, props)
  }
  const prefetch = () => { load().catch(() => {}) }
  return [Page, prefetch]
}
