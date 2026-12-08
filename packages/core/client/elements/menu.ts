import {
  KoreElement,
  define,
  ensureId,
  resolveTrigger,
  openFloating,
  type FloatingHandle,
  typeahead,
} from '../runtime.js'

const ITEM = '[role="menuitem"],[role="menuitemcheckbox"],[role="menuitemradio"]'

/**
 * <kore-menu placement="bottom-start" [trigger="context"]> — APG Menu Button.
 * Parts: trigger, panel (role=menu), items (role=menuitem / menuitemcheckbox / menuitemradio),
 * sub (wrapper) + sub-trigger + sub-panel for nested menus.
 */
export class KoreMenu extends KoreElement {
  static get observedAttributes() {
    return ['open']
  }

  #root?: FloatingHandle
  #subs = new Map<HTMLElement, FloatingHandle>()
  #typed = ''
  #typedTimer?: ReturnType<typeof setTimeout>
  #hoverTimer?: ReturnType<typeof setTimeout>
  #syncing = false

  get trigger() {
    const part = this.getPart<HTMLElement>('trigger')
    return this.isContext ? part : resolveTrigger(part)
  }
  get panel() {
    return this.getPart<HTMLElement>('panel')
  }
  get isContext() {
    return this.getAttribute('trigger') === 'context'
  }
  get isOpen() {
    return Boolean(this.#root)
  }

  protected setup(signal: AbortSignal) {
    const trigger = this.trigger
    const panel = this.panel
    if (trigger && panel) {
      ensureId(trigger, 'kore-menu-trigger')
      ensureId(panel, 'kore-menu')
      if (!this.isContext) {
        trigger.setAttribute('aria-haspopup', 'menu')
        trigger.setAttribute('aria-controls', panel.id)
        if (!trigger.hasAttribute('aria-expanded')) trigger.setAttribute('aria-expanded', 'false')
      }
      if (
        !panel.hasAttribute('aria-label') &&
        !panel.hasAttribute('aria-labelledby') &&
        !this.isContext
      ) {
        panel.setAttribute('aria-labelledby', ensureId(trigger, 'kore-menu-trigger'))
      }
    }
    if (this.isContext) {
      trigger?.addEventListener(
        'contextmenu',
        (event) => {
          event.preventDefault()
          this.openMenu('first', { x: event.clientX, y: event.clientY })
        },
        { signal }
      )
      trigger?.addEventListener(
        'keydown',
        (event) => {
          if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
            event.preventDefault()
            const rect = trigger.getBoundingClientRect()
            this.openMenu('first', { x: rect.left + 16, y: rect.top + 16 })
          }
        },
        { signal }
      )
    } else {
      trigger?.addEventListener(
        'click',
        () => (this.isOpen ? this.closeMenu(true) : this.openMenu('first')),
        { signal }
      )
      trigger?.addEventListener('keydown', (event) => this.onTriggerKey(event), { signal })
    }
    panel?.addEventListener('keydown', (event) => this.onMenuKey(event), { signal })
    panel?.addEventListener('click', (event) => this.onClick(event), { signal })
    panel?.addEventListener('pointermove', (event) => this.onHover(event), { signal })
    document.addEventListener(
      'pointerdown',
      (event) => {
        if (this.isOpen && !this.contains(event.target as Node)) this.closeMenu(false)
      },
      { signal, capture: true }
    )
    this.addEventListener(
      'focusout',
      (event) => {
        const next = event.relatedTarget as Node | null
        if (this.isOpen && next && !this.contains(next)) this.closeMenu(false)
      },
      { signal }
    )
  }

  protected teardown() {
    this.closeMenu(false)
  }

  attributeChangedCallback(_name: string, oldValue: string | null, newValue: string | null) {
    if (this.#syncing || oldValue === newValue || !this.isConnected) return
    if (newValue !== null && !this.isOpen) this.openMenu(null)
    if (newValue === null && this.isOpen) this.closeMenu(false)
  }

  /** Menu items directly owned by `menu` (not those of nested submenus). */
  items(menu: HTMLElement | null = this.panel): HTMLElement[] {
    if (!menu) return []
    return Array.from(menu.querySelectorAll<HTMLElement>(ITEM)).filter(
      (item) => item.closest('[role="menu"]') === menu && !item.hidden
    )
  }

  enabled(menu: HTMLElement | null) {
    return this.items(menu).filter((item) => item.getAttribute('aria-disabled') !== 'true')
  }

  openMenu(focus: 'first' | 'last' | null, point?: { x: number; y: number }) {
    const panel = this.panel
    const trigger = this.trigger
    if (!panel || !trigger) return
    if (this.isOpen) this.closeMenu(false)
    for (const item of this.items(panel)) item.tabIndex = -1
    this.#root = openFloating(panel, trigger, {
      placement: this.getAttribute('placement') ?? 'bottom-start',
      point,
    })
    if (!this.isContext) trigger.setAttribute('aria-expanded', 'true')
    this.reflect(true)
    const items = this.enabled(panel)
    const target = focus === 'last' ? items[items.length - 1] : items[0]
    if (focus && target) target.focus()
    else panel.focus()
    this.emit('kore:open')
  }

  closeMenu(focusTrigger: boolean) {
    clearTimeout(this.#hoverTimer)
    for (const sub of [...this.#subs.keys()]) this.closeSub(sub, false)
    if (!this.#root) return
    this.#root.close()
    this.#root = undefined
    if (!this.isContext) this.trigger?.setAttribute('aria-expanded', 'false')
    this.reflect(false)
    if (focusTrigger) this.trigger?.focus()
    this.emit('kore:close')
  }

  protected reflect(open: boolean) {
    this.#syncing = true
    this.toggleAttribute('open', open)
    this.#syncing = false
  }

  protected subPanelOf(subTrigger: HTMLElement) {
    return (
      subTrigger
        .closest('[data-kore-part="sub"]')
        ?.querySelector<HTMLElement>(':scope > [data-kore-part="sub-panel"]') ?? null
    )
  }

  openSub(subTrigger: HTMLElement, focusFirst: boolean) {
    const panel = this.subPanelOf(subTrigger)
    if (!panel) return
    const parentMenu = subTrigger.closest<HTMLElement>('[role="menu"]')
    // close sibling submenus
    for (const [open] of this.#subs) {
      if (open !== subTrigger && open.closest('[role="menu"]') === parentMenu)
        this.closeSub(open, false)
    }
    if (!this.#subs.has(subTrigger)) {
      ensureId(panel, 'kore-submenu')
      subTrigger.setAttribute('aria-controls', panel.id)
      for (const item of this.items(panel)) item.tabIndex = -1
      const rtl = getComputedStyle(this).direction === 'rtl'
      this.#subs.set(
        subTrigger,
        openFloating(panel, subTrigger, {
          placement: rtl ? 'left-start' : 'right-start',
          offset: 4,
        })
      )
      subTrigger.setAttribute('aria-expanded', 'true')
    }
    if (focusFirst) this.enabled(panel)[0]?.focus()
  }

  closeSub(subTrigger: HTMLElement, focus: boolean) {
    const panel = this.subPanelOf(subTrigger)
    // close nested ones first
    for (const [open] of [...this.#subs])
      if (open !== subTrigger && panel?.contains(open)) this.closeSub(open, false)
    this.#subs.get(subTrigger)?.close()
    this.#subs.delete(subTrigger)
    subTrigger.setAttribute('aria-expanded', 'false')
    if (focus) subTrigger.focus()
  }

  protected onTriggerKey(event: KeyboardEvent) {
    // Enter / Space activate the trigger natively (click → opens on the first item).
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      this.openMenu('first')
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      this.openMenu('last')
    }
  }

  protected onMenuKey(event: KeyboardEvent) {
    clearTimeout(this.#hoverTimer)
    const current = (event.target as Element).closest<HTMLElement>(ITEM)
    const menu = (current ?? (event.target as HTMLElement)).closest<HTMLElement>('[role="menu"]')
    if (!menu) return
    const items = this.enabled(menu)
    const index = current ? items.indexOf(current) : -1
    const isSub = menu !== this.panel
    const rtl = getComputedStyle(this).direction === 'rtl'
    const forward = rtl ? 'ArrowLeft' : 'ArrowRight'
    const back = rtl ? 'ArrowRight' : 'ArrowLeft'
    const focusAt = (i: number) => items[(i + items.length) % items.length]?.focus()

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        focusAt(index + 1)
        break
      case 'ArrowUp':
        event.preventDefault()
        focusAt(index === -1 ? -1 : index - 1)
        break
      case 'Home':
      case 'PageUp':
        event.preventDefault()
        focusAt(0)
        break
      case 'End':
      case 'PageDown':
        event.preventDefault()
        focusAt(items.length - 1)
        break
      case forward:
        if (current?.matches('[data-kore-part="sub-trigger"]')) {
          event.preventDefault()
          this.openSub(current, true)
        }
        break
      case back:
        if (isSub) {
          event.preventDefault()
          const owner = this.ownerOf(menu)
          if (owner) this.closeSub(owner, true)
        }
        break
      case 'Escape':
        event.preventDefault()
        event.stopPropagation()
        if (isSub) {
          const owner = this.ownerOf(menu)
          if (owner) this.closeSub(owner, true)
        } else this.closeMenu(true)
        break
      case 'Tab':
        this.closeMenu(false)
        break
      case 'Enter':
      case ' ':
        if (current) {
          event.preventDefault()
          if (current.matches('[data-kore-part="sub-trigger"]')) this.openSub(current, true)
          else current.click()
        }
        break
      default:
        if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
          clearTimeout(this.#typedTimer)
          this.#typed += event.key
          this.#typedTimer = setTimeout(() => (this.#typed = ''), 500)
          const labels = items.map((item) =>
            (item.getAttribute('data-label') ?? item.textContent ?? '').trim()
          )
          const next = typeahead(labels, this.#typed, index)
          if (next >= 0) items[next].focus()
        }
    }
  }

  protected ownerOf(menu: HTMLElement) {
    for (const [trigger] of this.#subs) if (this.subPanelOf(trigger) === menu) return trigger
    return (
      menu
        .closest('[data-kore-part="sub"]')
        ?.querySelector<HTMLElement>('[data-kore-part="sub-trigger"]') ?? null
    )
  }

  #pointer = ''

  protected onHover(event: PointerEvent) {
    // Browsers fire synthetic moves when content appears under a resting pointer: ignore those.
    const position = `${event.clientX},${event.clientY}`
    if (position === this.#pointer) return
    this.#pointer = position
    const item = (event.target as Element).closest<HTMLElement>(ITEM)
    if (!item || item.getAttribute('aria-disabled') === 'true') return
    if (document.activeElement !== item) item.focus({ preventScroll: true })
    clearTimeout(this.#hoverTimer)
    const menu = item.closest<HTMLElement>('[role="menu"]')
    this.#hoverTimer = setTimeout(() => {
      if (!this.isOpen || document.activeElement !== item) return
      if (item.matches('[data-kore-part="sub-trigger"]')) this.openSub(item, false)
      else
        for (const [open] of [...this.#subs])
          if (open.closest('[role="menu"]') === menu) this.closeSub(open, false)
    }, 120)
  }

  protected onClick(event: MouseEvent) {
    const item = (event.target as Element).closest<HTMLElement>(ITEM)
    if (!item) return
    if (item.getAttribute('aria-disabled') === 'true') {
      event.preventDefault()
      return
    }
    if (item.matches('[data-kore-part="sub-trigger"]')) {
      this.openSub(item, true)
      return
    }
    const role = item.getAttribute('role')
    const value = item.getAttribute('data-value') ?? (item.textContent ?? '').trim()
    if (role === 'menuitemcheckbox') {
      const checked = item.getAttribute('aria-checked') !== 'true'
      item.setAttribute('aria-checked', String(checked))
      this.emit('kore:select', { value, checked })
      item.dispatchEvent(new Event('change', { bubbles: true }))
      return
    }
    if (role === 'menuitemradio') {
      const group = item.closest('[role="group"]') ?? item.closest('[role="menu"]')
      for (const radio of group?.querySelectorAll('[role="menuitemradio"]') ?? [])
        radio.setAttribute('aria-checked', String(radio === item))
      this.emit('kore:select', { value, checked: true })
      item.dispatchEvent(new Event('change', { bubbles: true }))
      return
    }
    this.emit('kore:select', { value })
    this.closeMenu(!this.isContext)
  }
}

define('kore-menu', KoreMenu)
