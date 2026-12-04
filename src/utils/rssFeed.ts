// RSS feed of what you've finished, saved as feed.xml next to the
// exported site's index.html: the 50 most recent, each with its library,
// rating and the start of your review.

import type { Item } from '../types'
import { CATEGORIES } from '../categories'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const reviewOf = (it: Item) => it.gameReview ?? it.movieReview ?? it.seriesReview ?? it.animeReview ?? it.mangaReview ?? it.bookReview ?? it.vnReview ?? it.musicReview

export function buildRssFeed(items: Item[], title: string, now = new Date()): { xml: string; count: number } {
  const done = items
    .filter((i) => /^\d{4}-\d{2}-\d{2}/.test(i.finishedAt ?? ''))
    .sort((a, b) => b.finishedAt!.localeCompare(a.finishedAt!))
    .slice(0, 50)
  const entries = done.map((it) => {
    const library = CATEGORIES.find((c) => c.id === it.categoryId)?.label ?? it.categoryId
    const review = reviewOf(it)?.trim()
    const text = [
      library,
      it.rating ? `${'★'.repeat(Math.floor(it.rating))}${it.rating % 1 ? '½' : ''} (${it.rating}/5)` : '',
      review ? (review.length > 400 ? `${review.slice(0, 400)}…` : review) : '',
    ].filter(Boolean).join(' · ')
    const [y, m, d] = it.finishedAt!.slice(0, 10).split('-').map(Number)
    return [
      '    <item>',
      `      <title>${esc(it.title)}</title>`,
      `      <description>${esc(text)}</description>`,
      `      <category>${esc(library)}</category>`,
      `      <pubDate>${new Date(Date.UTC(y, m - 1, d, 12)).toUTCString()}</pubDate>`,
      `      <guid isPermaLink="false">omnio-${esc(it.id)}-${it.finishedAt!.slice(0, 10)}</guid>`,
      '    </item>',
    ].join('\n')
  })
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0">',
    '  <channel>',
    `    <title>${esc(title)}</title>`,
    '    <link>index.html</link>',
    `    <description>${esc(title)}: recently finished</description>`,
    `    <lastBuildDate>${now.toUTCString()}</lastBuildDate>`,
    '    <generator>Omnio</generator>',
    ...entries,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n')
  return { xml, count: done.length }
}
