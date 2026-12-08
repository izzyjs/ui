import { KoreElement, define, emit, focusables, installGlobal } from '../runtime.js'

let locks = 0
let previousOverflow = ''

function lockScroll() {
  if (locks++ === 0) {
    previousOverflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
  }
}
function unlockScroll() {
  locks = Math.max(0, locks - 1)
  if (locks === 0) document.documentElement.style.overflow = previousOverflow
}

/**
 * <kore-dialog id="..." [persistent] [variant="modal|drawer"] [side="start|end|bottom"] [open]>
 * wrapping a native `<dialog data-kore-part="dialog">`. Listens to `kore:dialog-open/close` on window.
 */
export class KoreDialog extends KoreElement {
  static get observedAttributes() {
    return ['open']
  }

  #restore: HTMLElement | null = null
  #locked = false
  #syncing = false

  get dialog() {
    return this.querySelector<HTMLDialogElement>('dialog')
  }
  get persistent() {
    return this.hasAttribute('persistent') && this.getAttribute('persistent') !== 'false'
  }
  get isOpen() {
    return Boolean(this.dialog?.open)
  }

  protected setup(signal: AbortSignal) {
    installGlobal()
    const dialog = this.dialog
    if (!dialog) return
    window.addEventListener(
      'kore:dialog-open',
      (event) => {
        if ((event as CustomEvent).detail?.id === this.id) this.show()
      },
      { signal }
    )
    window.addEventListener(
      'kore:dialog-close',
      (event) => {
        if ((event as CustomEvent).detail?.id === this.id) this.close()
      },
      { signal }
    )
    dialog.addEventListener(
      'cancel',
      (event) => {
        event.preventDefault()
        if (!this.persistent) this.close()
      },
      { signal }
    )
    // Native closes (form method="dialog", requestClose…). A late event from an earlier close is ignored.
    dialog.addEventListener(
      'close',
      () => {
        if (!dialog.open) this.afterClose()
      },
      { signal }
    )
    dialog.addEventListener(
      'click',
      (event) => {
        if ((event.target as Element).closest('[data-kore-part="close"]')) {
          this.close()
          return
        }
        // A click whose target is the <dialog> itself and lands outside its box hit the ::backdrop.
        if (event.target === dialog && !this.persistent && event.detail !== 0) {
          const rect = dialog.getBoundingClientRect()
          const inside =
            event.clientX >= rect.left &&
            event.clientX <= rect.right &&
            event.clientY >= rect.top &&
            event.clientY <= rect.bottom
          if (!inside) this.close()
        }
      },
      { signal }
    )
    if (this.hasAttribute('open') && !dialog.open) queueMicrotask(() => this.show())
  }

  protected teardown() {
    if (this.#locked) {
      unlockScroll()
      this.#locked = false
    }
  }

  attributeChangedCallback(_name: string, oldValue: string | null, newValue: string | null) {
    if (this.#syncing || oldValue === newValue || !this.isConnected) return
    if (newValue !== null) this.show()
    else this.close()
  }

  show() {
    const dialog = this.dialog
    if (!dialog || dialog.open) return
    const active = document.activeElement as HTMLElement | null
    this.#restore = active && active !== document.body ? active : this.#restore
    dialog.showModal()
    this.#shown = true
    if (!this.#locked) {
      lockScroll()
      this.#locked = true
    }
    this.reflect(true)
    const autofocus =
      dialog.querySelector<HTMLElement>('[autofocus]') ??
      focusables(dialog).find((el) => !el.matches('[data-kore-part="close"]')) ??
      focusables(dialog)[0]
    autofocus?.focus()
    this.emit('kore:open', { id: this.id })
  }

  close(returnValue?: string) {
    const dialog = this.dialog
    if (!dialog?.open) return
    dialog.close(returnValue)
    // The native `close` event is asynchronous: settle state now so `open` reflects it immediately.
    this.afterClose()
  }

  #shown = false

  protected afterClose() {
    if (!this.#shown) return
    this.#shown = false
    if (this.#locked) {
      unlockScroll()
      this.#locked = false
    }
    this.reflect(false)
    const restore = this.#restore
    this.#restore = null
    if (restore?.isConnected) restore.focus({ preventScroll: true })
    this.emit('kore:close', { id: this.id })
    emit(window, 'kore:dialog-closed', { id: this.id })
  }

  protected reflect(open: boolean) {
    this.#syncing = true
    this.toggleAttribute('open', open)
    this.#syncing = false
  }
}

define('kore-dialog', KoreDialog)
