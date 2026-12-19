import { describe, expect, it } from 'vitest'
import { arknightsMaterials, atRank, cleanText, cleanWiki, infobox, infoOutdated, readArknightsModules, tally, templates, zzzClean, zzzCosts, zzzSkillTable } from './unitInfo'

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
    expect(infoOutdated('arknights', { ...base, modules: [], version: 3 })).toBe(false)
    expect(infoOutdated('arknights', { ...base, modules: [], portrait: 'https://raw.githubusercontent.com/Aceship/Arknight-Images/main/avatars/x.png' })).toBe(true)
    expect(infoOutdated('genshin', base)).toBe(true)
    expect(infoOutdated('genshin', { ...base, version: 3 })).toBe(false)
    expect(infoOutdated('nikke', base)).toBe(false)
  })
})

describe('material costs', () => {
  it('adds up Arknights promotions, skill levels and masteries apart', () => {
    const ch = {
      rarity: 'TIER_6',
      phases: [{ evolveCost: null }, { evolveCost: [{ id: '3221', count: 5 }] }, { evolveCost: [{ id: '3223', count: 4 }] }],
      allSkillLvlup: [{ lvlUpCost: [{ id: '3301', count: 5 }] }, { lvlUpCost: [{ id: '3301', count: 5 }] }],
      skills: [{ levelUpCostCond: [{ levelUpCost: [{ id: '3303', count: 8 }] }] }],
    }
    const items = { 3221: { name: 'Caster Chip', iconId: 'MTL_ASC_CST1' }, 4001: { name: 'LMD' }, 3301: { name: 'Skill Summary - 1', iconId: 'MTL_SKILL1' } }
    const list = arknightsMaterials(ch, items) ?? []
    expect(list.find((m) => m.name === 'Caster Chip')).toMatchObject({ count: 5, group: 'ascension' })
    expect(list.find((m) => m.name === 'LMD')).toMatchObject({ count: 210_000, group: 'ascension' })
    expect(list.find((m) => m.name === 'Skill Summary - 1')).toMatchObject({ count: 10, group: 'skills' })
    expect(list.find((m) => m.name === '3303')).toMatchObject({ count: 8, group: 'mastery' })
    expect(list.find((m) => m.name === 'Caster Chip')?.icon).toMatch(/items\/icons\/mtl_asc_cst1\.png$/)
  })

  it('reads the cost cells of an expanded ZZZ table', () => {
    const html = `| [[File:Item Denny.png|48px|alt=Denny|link=Denny]] [[Denny]] 24,000 [[File:Item Basic Attack Certification Seal.png|48px]] [[Basic Attack Certification Seal]] 4
    |- | [[File:Item Denny.png|48px]] [[Denny]] 56,000`
    const t = tally('skills')
    const files = new Map<string, string>()
    zzzCosts(html, t, 2, files)
    expect(t.list()).toEqual([
      { name: 'Denny', count: 160_000, group: 'skills', icon: undefined },
      { name: 'Basic Attack Certification Seal', count: 8, group: 'skills', icon: undefined },
    ])
    expect(files.get('Denny')).toBe('Item Denny.png')
  })

  it('only counts the total row when the wiki table has one', () => {
    const html = `[[File:Item Denny.png|48px]] [[Denny]] 24,000 [[File:Item Denny.png|48px]] [[Denny]] 56,000 Total Promotion Cost (1 → 5) [[File:Item Denny.png|70px]] [[Denny]] 80,000`
    const t = tally('ascension')
    zzzCosts(html, t)
    expect(t.list()?.[0].count).toBe(80_000)
  })
})
