// Números da própria visita, medidos pelo navegador de quem abriu a página. Nada é enviado.
const store = { lcp: null, cls: 0, listeners: new Set() }
const emit = () => store.listeners.forEach((f) => f())
const observe = (type, fn) => { try { new PerformanceObserver((l) => { l.getEntries().forEach(fn); emit() }).observe({ type, buffered: true }) } catch { /* navegador sem suporte: o número não aparece */ } }

let started = false
export function startVitals() {
  if (started) return
  started = true
  observe('largest-contentful-paint', (e) => { store.lcp = e.startTime })
  if (PerformanceObserver.supportedEntryTypes?.includes('layout-shift')) observe('layout-shift', (e) => { if (!e.hadRecentInput) store.cls += e.value })
  else store.cls = null
}
export const onVitals = (f) => { store.listeners.add(f); return () => store.listeners.delete(f) }

export function readVitals() {
  const files = performance.getEntriesByType('resource').filter((e) => new URL(e.name).origin === location.origin)
  const scripts = files.filter((e) => /\.m?js(\?|$)/.test(e.name))
  const js = scripts.reduce((a, e) => a + (e.encodedBodySize || 0), 0)
  return { lcp: store.lcp, cls: store.cls, js: js || null, requests: files.length || null }
}
