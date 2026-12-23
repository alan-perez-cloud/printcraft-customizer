// Google Analytics 4 (el script se carga en index.html). Si está bloqueado, no hace nada.
type Gtag = (command: 'event', name: string, params?: Record<string, unknown>) => void

export function trackEvent(name: string, params?: Record<string, unknown>) {
  const gtag = (window as unknown as { gtag?: Gtag }).gtag
  if (typeof gtag === 'function') gtag('event', name, params)
}
