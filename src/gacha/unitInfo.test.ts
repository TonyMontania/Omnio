import { describe, expect, it } from 'vitest'
import { atRank, cleanText, cleanWiki, infobox, infoOutdated, readArknightsModules, templates, zzzClean, zzzSkillTable } from './unitInfo'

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

describe('Arknights modules', () => {
  it('reads each level\'s stats and what it changes', () => {
    const [m] = readArknightsModules([{
      uniEquipId: 'uniequip_002_chen', uniEquipName: 'Rhodes Island Standard Combat Sword', uniEquipIcon: 'uniequip_002_chen',
      typeIcon: 'swo-x', typeName1: 'SWO', typeName2: 'X',
      phases: [
        { equipLevel: 1, attributeBlackboard: [{ key: 'atk', value: 50 }, { key: 'attack_speed', value: 5 }], parts: [
          { target: 'TRAIT', overrideTraitDataBundle: { candidates: [{ additionalDescription: 'Deals <@ba.vup>{value:0%}</> more damage with skills', blackboard: [{ key: 'value', value: 0.1 }] }] }, addOrOverrideTalentDataBundle: { candidates: null } },
        ] },
        { equipLevel: 2, attributeBlackboard: [{ key: 'atk', value: 65 }], parts: [
          { target: 'TALENT_DATA_ONLY', overrideTraitDataBundle: { candidates: null }, addOrOverrideTalentDataBundle: { candidates: [{ name: 'Scolding', upgradeDescription: 'Restores {sp} SP every {interval} seconds.', blackboard: [{ key: 'sp', value: 1 }, { key: 'interval', value: 3 }] }] } },
        ] },
      ],
    }])
    expect(m.type).toBe('SWO-X')
    expect(m.icon).toMatch(/ui\/uniequiptype\/swo-x\.png$/)
    expect(m.levels[0].stats).toEqual([{ label: 'ATK', value: '+50' }, { label: 'ASPD', value: '+5' }])
    expect(m.levels[0].changes).toEqual(['Trait: Deals 10% more damage with skills'])
    expect(m.levels[1].changes).toEqual(['Scolding: Restores 1 SP every 3 seconds.'])
  })

  it('reloads pages saved before modules or with the old pictures', () => {
    const base = { source: 's', fetchedAt: 0, attributes: [], skills: [], dupes: [], lore: [] }
    expect(infoOutdated('arknights', base)).toBe(true)
    expect(infoOutdated('arknights', { ...base, modules: [] })).toBe(false)
    expect(infoOutdated('arknights', { ...base, modules: [], portrait: 'https://raw.githubusercontent.com/Aceship/Arknight-Images/main/avatars/x.png' })).toBe(true)
    expect(infoOutdated('genshin', base)).toBe(false)
  })
})
