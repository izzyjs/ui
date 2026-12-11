/**
 * `window.IzzyUI` global API + declarative `data-izzy-open` / `data-izzy-close` triggers.
 */
import { installLivewire } from './livewire.js'

export interface ToastOptions {
  tone?: 'neutral' | 'brand' | 'danger' | 'success' | 'warning' | 'info'
  title?: string
  duration?: number
}

export interface IzzyApi {
  version: string
  dialog: { open(id: string): void; close(id: string): void }
  toast(message: string, options?: ToastOptions): void
}

declare global {
  interface Window {
    IzzyUI: IzzyApi
  }
}

const KEY = Symbol.for('izzy.global')

/** Replaced with the package version by the client build (bin/build_client.mjs). */
declare const IZZY_PACKAGE_VERSION: string | undefined
const VERSION = typeof IZZY_PACKAGE_VERSION === 'string' ? IZZY_PACKAGE_VERSION : 'dev'

export function installGlobal(): IzzyApi {
  const w = window as any
  if (w[KEY]) return w.IzzyUI
  w[KEY] = true

  const api: IzzyApi = {
    version: VERSION,
    dialog: {
      open: (id: string) =>
        window.dispatchEvent(new CustomEvent('izzy:dialog-open', { detail: { id } })),
      close: (id: string) =>
        window.dispatchEvent(new CustomEvent('izzy:dialog-close', { detail: { id } })),
    },
    toast: (message: string, options: ToastOptions = {}) =>
      window.dispatchEvent(new CustomEvent('izzy:toast', { detail: { message, ...options } })),
  }
  w.IzzyUI = Object.assign(w.IzzyUI ?? {}, api)
  installLivewire()

  document.addEventListener('click', (event) => {
    const target = event.target as Element | null
    if (!target?.closest) return
    const opener = target.closest('[data-izzy-open]')
    if (opener) {
      event.preventDefault()
      api.dialog.open(opener.getAttribute('data-izzy-open')!)
      return
    }
    const closer = target.closest('[data-izzy-close]')
    if (closer) {
      const id =
        closer.getAttribute('data-izzy-close') ||
        closer.closest('izzy-dialog')?.getAttribute('id') ||
        ''
      if (id) api.dialog.close(id)
    }
  })
  return w.IzzyUI
}
