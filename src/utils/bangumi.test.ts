import { describe, it, expect } from 'vitest'
import { bangumiToPatch, cleanSummary, infoValues, type BangumiSubject } from './bangumi'

const donghua: BangumiSubject = {
  id: 199423,
  name: '魔道祖师',
  name_cn: '魔道祖师 前尘篇',
  summary: '　　第一段。\r\n　　第二段。 ',
  date: '2018-07-09',
  platform: 'WEB',
  eps: 15,
  total_episodes: 15,
  infobox: [
    { key: '中文名', value: '魔道祖师 前尘篇' },
    { key: '动画制作', value: '视美影业' },
  ],
}

const manhua: BangumiSubject = {
  id: 1,
  name: '一人之下',
  name_cn: '一人之下',
  date: '2016-08-01',
  platform: '漫画',
  eps: 0,
  volumes: 21,
  infobox: [
    { key: '别名', value: [{ v: 'the weirdo' }, { v: '异人' }] },
    { key: '出版社', value: '浙江人民美术出版社' },
    { key: '连载杂志', value: '腾讯动漫' },
    { key: '作者', value: '米二（天津动漫堂）' },
  ],
}

describe('bangumi', () => {
  it('reads string and list infobox values, splitting and dropping notes', () => {
    expect(infoValues(manhua, '作者')).toEqual(['米二'])
    expect(infoValues(manhua, '别名')).toEqual(['the weirdo', '异人'])
    expect(infoValues({ id: 2, name: 'x', infobox: [{ key: '动画制作', value: 'A、B' }] }, '动画制作')).toEqual(['A', 'B'])
  })

  it('trims full-width indents from the summary', () => {
    expect(cleanSummary(donghua.summary)).toBe('第一段。\n第二段。')
    expect(cleanSummary('  ')).toBeUndefined()
  })

  it('maps an animation subject', () => {
    expect(bangumiToPatch(donghua, 'anime')).toMatchObject({
      title: '魔道祖师',
      alternativeTitles: ['魔道祖师 前尘篇'],
      animeFormat: 'ona',
      totalEpisodes: '15',
      airedFrom: '2018-07-09',
      seasonYear: '2018',
      season: 'summer',
      studios: ['视美影业'],
    })
  })

  it('maps a book subject', () => {
    const p = bangumiToPatch(manhua, 'manga')
    expect(p).toMatchObject({ title: '一人之下', totalVolumes: '21', authors: ['米二'], publisher: '浙江人民美术出版社', magazine: '腾讯动漫' })
    expect(p.alternativeTitles).toEqual(['the weirdo', '异人'])
    expect(p.totalChapters).toBeUndefined()
  })
})
