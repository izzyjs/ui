/**
 * Accent- and case-insensitive text matching used by select, combobox and command.
 */
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}

/**
 * Scores how well `text` matches `query`: 0 = no match. Prefix matches beat word-start
 * matches, which beat substring matches, which beat in-order subsequence matches.
 */
export function score(query: string, text: string): number {
  const q = normalize(query)
  if (!q) return 1
  const t = normalize(text)
  if (!t) return 0
  if (t.startsWith(q)) return 100 - Math.min(t.length - q.length, 50) / 100
  const words = t.split(/[\s\-_/.,]+/)
  if (words.some((word) => word.startsWith(q))) return 75
  if (t.includes(q)) return 50
  const tokens = q.split(/\s+/).filter(Boolean)
  if (tokens.length > 1 && tokens.every((token) => t.includes(token))) return 40
  let index = 0
  for (const char of t) {
    if (char === q[index]) index++
    if (index === q.length) return 10
  }
  return 0
}

export function matches(query: string, ...texts: Array<string | null | undefined>): boolean {
  return texts.some((text) => text && score(query, text) > 0)
}

export interface FilterItem {
  label: string
  keywords?: string
}

/** Filters and sorts items by score (stable for equal scores). */
export function filterItems<T extends FilterItem>(items: T[], query: string, fuzzy = false): T[] {
  if (!normalize(query)) return [...items]
  return items
    .map((item, index) => ({
      item,
      index,
      s: Math.max(score(query, item.label), item.keywords ? score(query, item.keywords) * 0.9 : 0),
    }))
    .filter((entry) => entry.s >= (fuzzy ? 10 : 40))
    .sort((a, b) => b.s - a.s || a.index - b.index)
    .map((entry) => entry.item)
}

/** First-letter typeahead: returns the index of the next item starting with `buffer`. */
export function typeahead(labels: string[], buffer: string, fromIndex: number): number {
  const q = normalize(buffer)
  if (!q) return -1
  const count = labels.length
  const same = q.split('').every((char) => char === q[0])
  const needle = same ? q[0] : q
  const start = same || q.length === 1 ? fromIndex + 1 : fromIndex
  for (let i = 0; i < count; i++) {
    const index = (start + i + count) % count
    if (normalize(labels[index]).startsWith(needle)) return index
  }
  return -1
}
