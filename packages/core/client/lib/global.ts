/**
 * `window.Kore` global API + declarative `data-kore-open` / `data-kore-close` triggers.
 */
export interface ToastOptions {
  tone?: 'neutral' | 'brand' | 'danger' | 'success' | 'warning' | 'info'
  title?: string
  duration?: number
}

export interface KoreApi {
  version: string
  dialog: { open(id: string): void; close(id: string): void }
  toast(message: string, options?: ToastOptions): void
}

declare global {
  interface Window {
    Kore: KoreApi
  }
}

const KEY = Symbol.for('kore.global')

export function installGlobal(): KoreApi {
  const w = window as any
  if (w[KEY]) return w.Kore
  w[KEY] = true

  const api: KoreApi = {
    version: '0.2.0',
    dialog: {
      open: (id: string) =>
        window.dispatchEvent(new CustomEvent('kore:dialog-open', { detail: { id } })),
      close: (id: string) =>
        window.dispatchEvent(new CustomEvent('kore:dialog-close', { detail: { id } })),
    },
    toast: (message: string, options: ToastOptions = {}) =>
      window.dispatchEvent(new CustomEvent('kore:toast', { detail: { message, ...options } })),
  }
  w.Kore = Object.assign(w.Kore ?? {}, api)

  document.addEventListener('click', (event) => {
    const target = event.target as Element | null
    if (!target?.closest) return
    const opener = target.closest('[data-kore-open]')
    if (opener) {
      event.preventDefault()
      api.dialog.open(opener.getAttribute('data-kore-open')!)
      return
    }
    const closer = target.closest('[data-kore-close]')
    if (closer) {
      const id =
        closer.getAttribute('data-kore-close') ||
        closer.closest('kore-dialog')?.getAttribute('id') ||
        ''
      if (id) api.dialog.close(id)
    }
  })
  return w.Kore
}
