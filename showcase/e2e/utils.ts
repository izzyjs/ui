import type { Page } from '@playwright/test'

/** Records input/change (and kore:*) events fired on the elements matching `selector`. */
export async function recordEvents(page: Page, selector: string, types = ['input', 'change']) {
  await page.evaluate(
    ({ selector, types }) => {
      const el = document.querySelector(selector)!
      ;(el as any).__events = []
      for (const type of types) {
        el.addEventListener(type, (event) => {
          if (event.target === el) (el as any).__events.push(type)
        })
      }
    },
    { selector, types }
  )
  return () =>
    page.evaluate(
      (selector) => (document.querySelector(selector) as any).__events as string[],
      selector
    )
}

export function value(page: Page, selector: string) {
  return page.evaluate((selector) => (document.querySelector(selector) as any).value, selector)
}

/** Simulates a Livewire morph: detaches the element and inserts it back. */
export async function remount(page: Page, selector: string) {
  await page.evaluate((selector) => {
    const el = document.querySelector(selector)!
    const parent = el.parentNode!
    const next = el.nextSibling
    el.remove()
    parent.insertBefore(el, next)
  }, selector)
}

export function activeId(page: Page) {
  return page.evaluate(() => document.activeElement?.id ?? '')
}

export function activeText(page: Page) {
  return page.evaluate(() => (document.activeElement?.textContent ?? '').trim())
}
