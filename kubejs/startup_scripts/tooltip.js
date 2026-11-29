//物品名称配色
//金色(0xFFAA00)，粉色(0xFF80B5)，屎色(0x986126)
ItemEvents.modification(event => {
    event.modify('csd:kirby', item => {
        item.setItemName(Text.translate('item.csd.kirby').withColor(0xFF80B5))
    })
    event.modify('csd:golden_moon_core', item => {
        item.setItemName(Text.translate('block.csd.golden_moon_core').withColor(0xFFAA00))
    })
    event.modify('csd:ominous_mechanism', item => {
        item.setItemName(Text.translate('item.csd.ominous_mechanism').withColor(0x986126))
    })
    event.modify('poopsky:golden_poop', item => {
        item.setItemName(Text.translate('item.poopsky.golden_poop').withColor(0xFFAA00))
    })
    
})

//机械动力风Tooltip

CreateTooltipEvents.register(event => {
    event.add('csd:iron_sandpaper', 'STANDARD_CREATE')
    event.addWithKey(
        'csd:plant_downgrade_smithing_template',
        'STANDARD_CREATE',
        'item.csd.plant_downgrade_smithing_template'
    )
    event.addWithKey(
        'csd:plant_upgrade_smithing_template',
        'STANDARD_CREATE',
        'item.csd.plant_upgrade_smithing_template'
    )
    event.addWithKey(
        'csd:golden_moon_core',
        'STANDARD_CREATE',
        'block.csd.golden_moon_core'
    )
    event.addWithKey(
        'csd:ominous_mechanism',
        'STANDARD_CREATE',
        'item.csd.ominous_mechanism'
    )
})
