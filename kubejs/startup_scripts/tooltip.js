//物品名称配色
//金色(0xFFAA00)，粉色(0xFF80B5)，屎色(0x986126)，紫色(0xFF55FF)，土豆色(0xD4A64A)，红色(0xFF5555)
ItemEvents.modification(event => {
    //卡比
    event.modify('csd:kirby', item => {
        item.setItemName(Text.translate('item.csd.kirby').withColor(0xFF80B5))
    })
    //金色星核
    event.modify('csd:golden_moon_core', item => {
        item.setItemName(Text.translate('block.csd.golden_moon_core').withColor(0xFFAA00))
    })
    //污秽构件
    event.modify('csd:ominous_mechanism', item => {
        item.setItemName(Text.translate('item.csd.ominous_mechanism').withColor(0x986126))
    })
    //金粪便
    event.modify('poopsky:golden_poop', item => {
        item.setItemName(Text.translate('item.poopsky.golden_poop').withColor(0xFFAA00))
    })
    //扭蛋机
    event.modify('poopsky:gacha_machine', item => {
        item.setItemName(Text.translate('block.poopsky.gacha_machine').withColor(0xFF55FF))
    })
    //土豆服务器
    event.modify('fluidlogistics:potato_server', item => {
        item.setItemName(Text.translate('block.fluidlogistics.potato_server').withColor(0xD4A64A))
    })
    //紫晶芯片
    event.modify('csd:amethyst_integrated_circuit', item => {
        item.setItemName(Text.translate('item.csd.amethyst_integrated_circuit').withColor(0xFF55FF))
    })
    //集成电路
    event.modify('create:integrated_circuit', item => {
        item.setItemName(Text.translate('item.create.integrated_circuit').withColor(0xFFAA00))
    })
    //金鲸
    event.modify('csd:seekdeep', item => {
        item.setItemName(Text.translate('item.csd.seekdeep').withColor(0xFF5555))
    })
    
    //金基米
    event.modify('laowu:cat_roly_poly', item => {
        item.setItemName(Text.translate('item.laowu.cat_roly_poly').withColor(0xFFAA00))
    })
    //黄金φ
    event.modify('csd:golden_phi', item => {
        item.setItemName(Text.translate('item.csd.golden_phi').withColor(0xFFAA00))
    })
    //金蛆
    event.modify('csd:golden_maggot', item => {
        item.setItemName(Text.translate('item.csd.golden_maggot').withColor(0xFFAA00))
    })
    //轮回余烬
    event.modify('csd:eternal_flour', item => {
        item.setItemName(Text.translate('item.csd.eternal_flour').withColor(0xFF55FF))
    })
    //雷火硬币
    event.modify('csd:thunderfire_coin_modifier', item => {
        item.setItemName(Text.translate('item.csd.thunderfire_coin_modifier').withColor(0xFF55FF))
    })
    //金火硬币
    event.modify('csd:goldfire_coin_modifier', item => {
        item.setItemName(Text.translate('item.csd.goldfire_coin_modifier').withColor(0xFFAA00))
    })
    

    
    
    
})

//机械动力风Tooltip

CreateTooltipEvents.register(event => {
    event.addWithKey(
        'csd:liquid_void_bucket',
        'STANDARD_CREATE',
        'item.csd.liquid_void_bucket'
    )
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
    event.addWithKey(
        'csd:cursed_coin',
        'STANDARD_CREATE',
        'item.csd.cursed_coin'
    )
    event.addWithKey(
        'csd:burning_coal',
        'STANDARD_CREATE',
        'item.csd.burning_coal'
    )
    event.addWithKey(
        'csd:golden_sandpaper',
        'STANDARD_CREATE',
        'item.csd.golden_sandpaper'
    )
    event.addWithKey(
        'poopsky:golden_poop',
        'STANDARD_CREATE',
        'item.csd.golden_poop'
    )
    event.addWithKey(
        'csd:poop_hydraulic_engine',
        'STANDARD_CREATE',
        'item.csd.poop_hydraulic_engine'
    )
    event.addWithKey(
        'csd:golden_maggot',
        'STANDARD_CREATE',
        'item.csd.golden_maggot'
    )
    event.addWithKey(
        'poopsky:golden_shit',
        'STANDARD_CREATE',
        'item.csd.golden_shit'
    )
    event.addWithKey(
        'illagerinvasion:horn_of_sight',
        'STANDARD_CREATE',
        'item.csd.horn_of_sight'
    )
    event.addWithKey(
        'minecraft:leather_boots',
        'STANDARD_CREATE',
        'item.csd.leather_boots'
    )
    if (Platform.isLoaded('ae2') && Platform.isLoaded('ohmymeteors')) {
        event.addWithKey(
            'ae2:meteorite_compass',
            'STANDARD_CREATE',
            'item.csd.meteorite_compass'
        )
        event.addWithKey(
            'csd:brass_compass',
            'STANDARD_CREATE',
            'item.csd.brass_compass'
        )
    }
})
