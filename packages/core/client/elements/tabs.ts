import { IzzyFormElement, define, ensureId } from '../runtime.js'

/**
 * <izzy-tabs value="overview" [orientation="vertical"] [name="tab"]> — APG Tabs with automatic activation.
 * Parts: `[role=tablist]`, tabs `[role=tab][data-value]`, panels `[role=tabpanel][data-value]`.
 */
export class IzzyTabs extends IzzyFormElement<string> {
  static get observedAttributes() {
    return ['value', 'disabled', 'required', 'orientation']
  }

  get vertical() {
    return this.getAttribute('orientation') === 'vertical'
  }

  tabs(): HTMLElement[] {
    return Array.from(this.querySelectorAll<HTMLElement>('[role="tab"]')).filter(
      (tab) => tab.closest('izzy-tabs') === this
    )
  }

  panels(): HTMLElement[] {
    return Array.from(this.querySelectorAll<HTMLElement>('[role="tabpanel"]')).filter(
      (panel) => panel.closest('izzy-tabs') === this
    )
  }

  protected tabValue(tab: Element) {
    return tab.getAttribute('data-value') ?? ''
  }

  protected parse(raw: string | null) {
    return raw ?? ''
  }

  protected stringify(value: string) {
    return value ?? ''
  }

  protected setup(signal: AbortSignal) {
    this.isolateInnerEvents(signal)
    this.addEventListener(
      'click',
      (event) => {
        const tab = (event.target as Element).closest<HTMLElement>('[role="tab"]')
        if (!tab || tab.closest('izzy-tabs') !== this || this.isTabDisabled(tab)) return
        this.select(tab, true)
      },
      { signal }
    )
    this.addEventListener('keydown', (event) => this.onKeydown(event), { signal })
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null) {
    super.attributeChangedCallback(name, oldValue, newValue)
    if (name === 'orientation' && this.isConnected) this.render()
  }

  protected isTabDisabled(tab: Element) {
    return tab.getAttribute('aria-disabled') === 'true' || (tab as HTMLButtonElement).disabled
  }

  select(tab: HTMLElement, user: boolean) {
    this.setValue(this.tabValue(tab), user)
    if (user) this.emit('izzy:select', { value: this.current })
  }

  protected render() {
    const tabs = this.tabs()
    if (!tabs.length) return
    const list = this.querySelector('[role="tablist"]')
    list?.setAttribute('aria-orientation', this.vertical ? 'vertical' : 'horizontal')
    let selected = tabs.find(
      (tab) => this.tabValue(tab) === this.current && !this.isTabDisabled(tab)
    )
    if (!selected) selected = tabs.find((tab) => !this.isTabDisabled(tab)) ?? tabs[0]
    const panels = this.panels()
    for (const tab of tabs) {
      const active = tab === selected
      tab.setAttribute('aria-selected', String(active))
      tab.tabIndex = active ? 0 : -1
      tab.toggleAttribute('data-izzy-selected', active)
      const panel = panels.find((p) => p.getAttribute('data-value') === this.tabValue(tab))
      if (panel) {
        tab.setAttribute('aria-controls', ensureId(panel, 'izzy-tabpanel'))
        panel.setAttribute('aria-labelledby', ensureId(tab, 'izzy-tab'))
        panel.hidden = !active
        if (!panel.hasAttribute('tabindex')) panel.tabIndex = 0
      }
    }
    this.positionIndicator(selected)
  }

  /** Moves the sliding indicator (`[data-izzy-part=indicator]`) under the selected tab. */
  protected positionIndicator(tab: HTMLElement) {
    const indicator = this.getPart('indicator')
    if (!indicator) return
    requestAnimationFrame(() => {
      if (!tab.isConnected) return
      const box = indicator.parentElement!.getBoundingClientRect()
      const rect = tab.getBoundingClientRect()
      indicator.style.setProperty(
        '--izzy-x',
        `${rect.left - box.left + (indicator.parentElement!.scrollLeft || 0)}px`
      )
      indicator.style.setProperty('--izzy-y', `${rect.top - box.top}px`)
      indicator.style.setProperty('--izzy-w', `${rect.width}px`)
      indicator.style.setProperty('--izzy-h', `${rect.height}px`)
      indicator.setAttribute('data-izzy-ready', '')
    })
  }

  protected onKeydown(event: KeyboardEvent) {
    const tab = (event.target as Element).closest<HTMLElement>('[role="tab"]')
    if (!tab || tab.closest('izzy-tabs') !== this) return
    const tabs = this.tabs().filter((t) => !this.isTabDisabled(t))
    const index = tabs.indexOf(tab)
    const rtl = getComputedStyle(this).direction === 'rtl'
    const prev = this.vertical ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft'
    const next = this.vertical ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight'
    let target: HTMLElement | undefined
    if (event.key === next) target = tabs[(index + 1) % tabs.length]
    else if (event.key === prev) target = tabs[(index - 1 + tabs.length) % tabs.length]
    else if (event.key === 'Home') target = tabs[0]
    else if (event.key === 'End') target = tabs[tabs.length - 1]
    if (!target) return
    event.preventDefault()
    target.focus()
    this.select(target, true)
  }
}

define('izzy-tabs', IzzyTabs)
