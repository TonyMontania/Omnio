
const CARD = '.item-card'

const cardsIn = (root: HTMLElement) => Array.from(root.querySelectorAll<HTMLElement>(`:scope > ${CARD}`))

/** One card is reachable with Tab (the last one used, else the first); arrows move from there. */
function settle(root: HTMLElement) {
  const cards = cardsIn(root)
  if (cards.length === 0) return
  const current = cards.find((c) => c.tabIndex === 0) ?? cards[0]
  for (const c of cards) {
    const want = c === current ? 0 : -1
    if (c.tabIndex !== want || !c.hasAttribute('tabindex')) c.tabIndex = want
  }
}

/** The card above or below `from`: the one in the next row whose middle is closest. */
function vertical(cards: HTMLElement[], from: HTMLElement, down: boolean): HTMLElement | undefined {
  const a = from.getBoundingClientRect()
  const mid = a.left + a.width / 2
  const rows = cards
    .map((c) => ({ c, r: c.getBoundingClientRect() }))
    .filter(({ r }) => (down ? r.top >= a.bottom - 2 : r.bottom <= a.top + 2))
  if (rows.length === 0) return undefined
  const rowTop = down ? Math.min(...rows.map(({ r }) => r.top)) : Math.max(...rows.map(({ r }) => r.top))
  const row = rows.filter(({ r }) => Math.abs(r.top - rowTop) < 4)
  row.sort((x, y) => Math.abs(x.r.left + x.r.width / 2 - mid) - Math.abs(y.r.left + y.r.width / 2 - mid))
  return row[0]?.c
}

/**
 * Keyboard use for a grid or list of item cards: arrows move between
 * cards, Home / End jump to the ends, Enter opens, Space selects and the
 * Menu key (or Shift+F10) opens the card's menu. Call it with the element whose children are the cards. Returns the cleanup.
 */
export function attachCardGridNav(root: HTMLElement): () => void {

  settle(root)
  const observer = new MutationObserver(() => settle(root))
  observer.observe(root, { childList: true })

  const onFocusIn = (e: FocusEvent) => {
    const card = e.target as HTMLElement
    if (!card.matches?.(CARD) || card.parentElement !== root) return
    for (const c of cardsIn(root)) c.tabIndex = c === card ? 0 : -1
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const card = e.target as HTMLElement
    if (!card.matches?.(CARD) || card.parentElement !== root) return
    if (e.ctrlKey || e.altKey || e.metaKey) return
    const cards = cardsIn(root)
    const i = cards.indexOf(card)
    let next: HTMLElement | undefined
    switch (e.key) {
      case 'ArrowRight': next = cards[i + 1]; break
      case 'ArrowLeft': next = cards[i - 1]; break
      case 'ArrowDown': next = vertical(cards, card, true) ?? (root.matches('.grid') ? undefined : cards[i + 1]); break
      case 'ArrowUp': next = vertical(cards, card, false) ?? (root.matches('.grid') ? undefined : cards[i - 1]); break
      case 'Home': next = cards[0]; break
      case 'End': next = cards[cards.length - 1]; break
      case 'Enter':
        e.preventDefault()
        card.click()
        return
      case ' ':
        e.preventDefault()
        card.dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }))
        return
      case 'ContextMenu':
      case 'F10': {
        if (e.key === 'F10' && !e.shiftKey) return
        e.preventDefault()
        const r = card.getBoundingClientRect()
        card.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: r.left + 24, clientY: r.top + 24 }))
        return
      }
      default: return
    }
    e.preventDefault()
    if (!next) return
    next.focus()
    next.scrollIntoView({ block: 'nearest' })
  }

  root.addEventListener('focusin', onFocusIn)
  root.addEventListener('keydown', onKeyDown)
  return () => {
    observer.disconnect()
    root.removeEventListener('focusin', onFocusIn)
    root.removeEventListener('keydown', onKeyDown)
  }
}
