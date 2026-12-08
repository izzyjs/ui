import {
  KoreElement,
  define,
  prefersReducedMotion,
  installGlobal,
  type ToastOptions,
} from '../runtime.js'

export interface ToastData extends ToastOptions {
  message: string
}

const TONES = ['neutral', 'brand', 'danger', 'success', 'warning', 'info']

/**
 * <kore-toaster max="5" duration="5000" data-initial='[{"message":"Saved","tone":"success"}]'>
 * with `<ol data-kore-part="list">` and `<template data-kore-part="template">` (one toast `<li>` with parts
 * `title`, `message`, `close` and `[data-kore-tone-icon=<tone>]` icons). Listens to `kore:toast` on window.
 */
export class KoreToaster extends KoreElement {
  #timers = new WeakMap<
    HTMLElement,
    { remaining: number; started: number; id?: ReturnType<typeof setTimeout> }
  >()
  #initialised = false

  get list() {
    return this.getPart<HTMLElement>('list')
  }
  get template() {
    return this.querySelector<HTMLTemplateElement>('template[data-kore-part="template"]')
  }
  get max() {
    return Math.max(1, Number(this.getAttribute('max') ?? 5))
  }

  protected setup(signal: AbortSignal) {
    installGlobal()
    window.addEventListener(
      'kore:toast',
      (event) => {
        const detail = (event as CustomEvent).detail
        // Livewire 3 dispatches named params as detail; accept arrays ([{...}]) too.
        const data = Array.isArray(detail) ? detail[0] : detail
        if (data && (data.message || data.title)) this.show(data)
      },
      { signal }
    )
    const list = this.list
    list?.addEventListener(
      'click',
      (event) => {
        const close = (event.target as Element).closest('[data-kore-part="close"]')
        const toast = close?.closest<HTMLElement>('[data-kore-part="toast"]')
        if (toast) this.dismiss(toast)
      },
      { signal }
    )
    list?.addEventListener('pointerenter', () => this.pauseAll(true), { signal })
    list?.addEventListener('pointerleave', () => this.pauseAll(false), { signal })
    list?.addEventListener('focusin', () => this.pauseAll(true), { signal })
    list?.addEventListener(
      'focusout',
      (event) => {
        if (!list.contains(event.relatedTarget as Node)) this.pauseAll(false)
      },
      { signal }
    )
    list?.addEventListener(
      'keydown',
      (event) => {
        const toast = (event.target as Element).closest<HTMLElement>('[data-kore-part="toast"]')
        if (event.key === 'Escape' && toast) this.dismiss(toast)
      },
      { signal }
    )
    this.swipe(signal)
    // Initial toasts (server flash) are shown once, not again after a morph.
    if (!this.#initialised) {
      this.#initialised = true
      const raw = this.getAttribute('data-initial')
      if (raw) {
        try {
          const initial = JSON.parse(raw)
          for (const toast of Array.isArray(initial) ? initial : [initial]) {
            if (toast) this.show(typeof toast === 'string' ? { message: toast } : toast)
          }
        } catch {
          /* ignore malformed JSON */
        }
        this.removeAttribute('data-initial')
      }
    }
  }

  toasts(): HTMLElement[] {
    return Array.from(
      this.list?.querySelectorAll<HTMLElement>(
        '[data-kore-part="toast"]:not([data-kore-leaving])'
      ) ?? []
    )
  }

  show(data: ToastData): HTMLElement | null {
    const template = this.template
    const list = this.list
    if (!template || !list) return null
    const fragment = template.content.cloneNode(true) as DocumentFragment
    const toast = fragment.querySelector<HTMLElement>('[data-kore-part="toast"]')
    if (!toast) return null
    const tone = TONES.includes(data.tone ?? '') ? data.tone! : 'neutral'
    toast.setAttribute('data-tone', tone)
    if (tone === 'danger') toast.setAttribute('role', 'alert')
    for (const icon of toast.querySelectorAll('[data-kore-tone-icon]')) {
      if (icon.getAttribute('data-kore-tone-icon') !== tone) icon.remove()
    }
    const title = toast.querySelector<HTMLElement>('[data-kore-part="title"]')
    const message = toast.querySelector<HTMLElement>('[data-kore-part="message"]')
    if (title) {
      if (data.title) title.textContent = data.title
      else title.remove()
    }
    if (message) {
      if (data.message) message.textContent = data.message
      else message.remove()
    }
    list.append(toast)
    // enforce max
    const visible = this.toasts()
    for (const extra of visible.slice(0, Math.max(0, visible.length - this.max)))
      this.dismiss(extra)
    const duration = data.duration ?? Number(this.getAttribute('duration') ?? 5000)
    if (duration > 0 && Number.isFinite(duration)) {
      this.#timers.set(toast, { remaining: duration, started: Date.now() })
      if (!list.matches(':hover') && !list.contains(document.activeElement)) this.resume(toast)
    }
    this.emit('kore:open', { ...data, tone })
    return toast
  }

  dismiss(toast: HTMLElement) {
    if (toast.hasAttribute('data-kore-leaving')) return
    const timer = this.#timers.get(toast)
    if (timer?.id) clearTimeout(timer.id)
    this.#timers.delete(toast)
    const hadFocus = toast.contains(document.activeElement)
    toast.setAttribute('data-kore-leaving', '')
    const remove = () => {
      toast.remove()
      if (hadFocus)
        this.toasts().at(-1)?.querySelector<HTMLElement>('[data-kore-part="close"]')?.focus()
    }
    if (prefersReducedMotion() || typeof toast.animate !== 'function') remove()
    else {
      const animation = toast.animate(
        [
          { opacity: 1 },
          {
            opacity: 0,
            transform: `${getComputedStyle(toast).transform === 'none' ? '' : getComputedStyle(toast).transform} scale(0.96)`,
          },
        ],
        { duration: 160, easing: 'ease-in' }
      )
      animation.onfinish = remove
      animation.oncancel = remove
    }
    this.emit('kore:close')
  }

  protected resume(toast: HTMLElement) {
    const timer = this.#timers.get(toast)
    if (!timer || timer.id) return
    timer.started = Date.now()
    timer.id = setTimeout(() => this.dismiss(toast), timer.remaining)
  }

  protected pause(toast: HTMLElement) {
    const timer = this.#timers.get(toast)
    if (!timer?.id) return
    clearTimeout(timer.id)
    timer.id = undefined
    timer.remaining = Math.max(500, timer.remaining - (Date.now() - timer.started))
  }

  protected pauseAll(paused: boolean) {
    this.toggleAttribute('data-kore-paused', paused)
    for (const toast of this.toasts()) paused ? this.pause(toast) : this.resume(toast)
  }

  protected swipe(signal: AbortSignal) {
    let toast: HTMLElement | null = null
    let startX = 0
    let dx = 0
    this.addEventListener(
      'pointerdown',
      (event) => {
        if (event.pointerType !== 'touch') return
        toast = (event.target as Element).closest<HTMLElement>('[data-kore-part="toast"]')
        startX = event.clientX
        dx = 0
      },
      { signal }
    )
    this.addEventListener(
      'pointermove',
      (event) => {
        if (!toast) return
        dx = event.clientX - startX
        toast.style.transform = `translateX(${dx}px)`
        toast.style.opacity = String(Math.max(0.2, 1 - Math.abs(dx) / 240))
      },
      { signal }
    )
    const end = () => {
      if (!toast) return
      const target = toast
      toast = null
      if (Math.abs(dx) > 80) this.dismiss(target)
      else {
        target.style.transform = ''
        target.style.opacity = ''
      }
    }
    this.addEventListener('pointerup', end, { signal })
    this.addEventListener('pointercancel', end, { signal })
  }
}

define('kore-toaster', KoreToaster)
