import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

async function blockingViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
    .analyze()
  return results.violations
    .filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')
    .map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      nodes: violation.nodes
        .slice(0, 5)
        .map(
          (node) =>
            `${node.target.join(' ')} — ${node.failureSummary?.split('\n').slice(0, 3).join(' ')}`
        ),
    }))
}

for (const theme of ['light', 'dark'] as const) {
  for (const path of ['/']) {
    test(`${path} has no serious or critical axe violations (${theme})`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(`${path}?theme=${theme}`)
      await page.waitForFunction(() => customElements.get('izzy-menu'))
      const summary = await blockingViolations(page)
      expect(summary, JSON.stringify(summary, null, 2)).toEqual([])
    })
  }

  test(`open overlays have no serious or critical axe violations (${theme})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(`/?theme=${theme}`)
    await page.waitForFunction(() => customElements.get('izzy-menu'))
    await page.locator('#menu-view [data-izzy-part="trigger"] button').click()
    let summary = await blockingViolations(page)
    expect(summary, JSON.stringify(summary, null, 2)).toEqual([])
    await page.keyboard.press('Escape')
    await page.evaluate(() => (window as any).IzzyUI.dialog.open('dialog-demo'))
    summary = await blockingViolations(page)
    expect(summary, JSON.stringify(summary, null, 2)).toEqual([])
  })
}
