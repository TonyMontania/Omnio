import { describe, expect, it } from 'vitest'
import { cleanText, cleanWiki, infobox, templates } from './unitInfo'

const page = `{{Operator infobox
|name = Perlica
|class = Caster
|element = Electric
|exp1d = Team Management: Industrial Science
Perlica has the managerial powers.
}}
==Combat Skills==
{{Combat skill
|name= Protocol ω: Strike
|icon= Skill-Perlica
|type= {{SB|2}}
|desc= <b>SKILL:</b> Deals {{Color|Electric DMG|6}} and [[Electric Infliction|infliction]].
}}`

describe('wiki reading', () => {
  it('reads the infobox, multi-line values included', () => {
    const box = infobox(page)
    expect(box).toMatchObject({ name: 'Perlica', class: 'Caster', element: 'Electric' })
    expect(box.exp1d).toBe('Team Management: Industrial Science\nPerlica has the managerial powers.')
  })

  it('splits templates on top-level pipes and keeps inline template text', () => {
    const [skill] = templates(page, 'Combat skill')
    expect(skill.name).toBe('Protocol ω: Strike')
    expect(skill.type).toBe('{{SB|2}}')
    expect(cleanWiki(skill.desc)).toBe('SKILL: Deals Electric DMG and infliction.')
    expect(templates(page, 'Combat')).toHaveLength(0)
  })

  it('cleans game markup', () => {
    expect(cleanText('<color=#FFD780FF>Normal Attack</color>\nUp to 4 strikes.{LINK#N1}x{/LINK}')).toBe('Normal Attack\nUp to 4 strikes.x')
    expect(cleanText('Deals <@ba.vup>145%</> of ATK')).toBe('Deals 145% of ATK')
  })
})
