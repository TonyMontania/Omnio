import { describe, expect, it } from 'vitest'
import { atRank, cleanText, cleanWiki, infobox, templates, zzzClean, zzzSkillTable } from './unitInfo'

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

  it('reads the skill table of a Zenless Zone Zero agent', () => {
    const icon = '<span class="zzw-icon  " title="Dodge">[[File:Icon Dodge.png|24px|alt=Dodge|link=]]</span>'
    const html = `<div class="hidden">{| class="block-header"\n|<center><big>${icon} Dodge</big></center>\n|}</div>`
      + '<table class="wikitable skill-table"><tr><td>[[Dodge: Vortex|Dodge: Vortex]]</td><td>[[Dodge]]</td><td></td></tr>'
      + `<tr><td colspan="3" style="text-align:left">Press ${icon} to activate:<br />A rapid dash dodge.\n<div class="zzw-collapsible">scaling</div></td></tr></table>`
    expect(zzzSkillTable(html)).toEqual([{ kind: 'Dodge', name: 'Dodge: Vortex', description: 'Press Dodge to activate:\nA rapid dash dodge.', file: 'Icon Dodge.png' }])
  })

  it('keeps the values the ZZZ wiki colours, not the colour', () => {
    expect(zzzClean('Increases {{color|Physical DMG}} by {{color|green|20%}}.')).toBe('Increases Physical DMG by 20%.')
  })

  it('picks one refinement level out of "a/b/c/d/e" values', () => {
    expect(atRank('Energy Regen +12.8%/16%/19.2%/22.4%/25.6%. Stacks 3/3/3/3/3 times, at 1/2/3.', 1)).toBe('Energy Regen +16%. Stacks 3 times, at 1/2/3.')
  })
})
