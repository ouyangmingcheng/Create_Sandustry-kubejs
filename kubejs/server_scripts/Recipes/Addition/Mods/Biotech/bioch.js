//生物制造（字面意思）


ServerEvents.recipes(event =>{
    if (!Platform.isLoaded('create_biotech')) return

    //蜘蛛
    C.sequenced_assembly(
        [
        CreateItem.of('create_biotech:large_cardboard_box[custom_data={CapturedEntity:{id:"minecraft:spider"},CapturedEntityDescId:"entity.minecraft.spider"}]',0.7),
        CreateItem.of('minecraft:cobweb',0.1),
        CreateItem.of('minecraft:spider_eye',0.15),
        CreateItem.of('supplementaries:spider_head',0.05)
        ],
        'create_biotech:empty_large_cardboard_box',
        [
            C.deploying('csd:incomplete_cardboard_box',['csd:incomplete_cardboard_box','minecraft:redstone']),
            C.deploying('csd:incomplete_cardboard_box',['csd:incomplete_cardboard_box','minecraft:string']),
            C.deploying('csd:incomplete_cardboard_box',['csd:incomplete_cardboard_box','createsandustry:living_sand'])
        ]
    )
    .transitionalItem('csd:incomplete_cardboard_box')
    .loops(8)
    .id('csd:spider_deploying')
    //苦力怕
    C.sequenced_assembly(
        [
            CreateItem.of('create_biotech:large_cardboard_box[custom_data={CapturedEntity:{id:"minecraft:creeper"},CapturedEntityDescId:"entity.minecraft.creeper"}]',0.8),
            CreateItem.of('minecraft:tnt',0.15),
            CreateItem.of('minecraft:creeper_head',0.05)
        ],
        'create_biotech:empty_large_cardboard_box',
        [
            C.deploying('csd:incomplete_cardboard_box',['csd:incomplete_cardboard_box','minecraft:lime_dye']),
            C.deploying('csd:incomplete_cardboard_box',['csd:incomplete_cardboard_box','minecraft:gunpowder']),
            C.deploying('csd:incomplete_cardboard_box',['csd:incomplete_cardboard_box','createsandustry:living_sand'])
        ]

    )
    .transitionalItem('csd:incomplete_cardboard_box')
    .loops(4)
    .id('csd:creeper_deploying')

    //猪灵
    C.sequenced_assembly(
        [
            CreateItem.of('create_biotech:large_cardboard_box[custom_data={CapturedEntity:{id:"minecraft:piglin"},CapturedEntityDescId:"entity.minecraft.piglin"}]',0.8),
            CreateItem.of('minecraft:piglin_head',0.05),
            CreateItem.of('minecraft:gold_ingot',0.1),
            CreateItem.of('create_biotech:large_cardboard_box[custom_data={CapturedEntity:{id:"createsandustry:qunyou"},CapturedEntityDescId:"entity.createsandustry.qunyou"}]',0.05)

        ],
        'create_biotech:empty_large_cardboard_box',
        [
            C.deploying('csd:incomplete_cardboard_box',['csd:incomplete_cardboard_box','minecraft:porkchop']),
            C.deploying('csd:incomplete_cardboard_box',['csd:incomplete_cardboard_box','minecraft:gilded_blackstone']),
            C.deploying('csd:incomplete_cardboard_box',['csd:incomplete_cardboard_box','createsandustry:living_sand'])
        ]
    )
    .transitionalItem('csd:incomplete_cardboard_box')
    .loops(4)
    .id('csd:piglin_deploying')
    //兔子
    C.sequenced_assembly(
        [
            CreateItem.of('create_biotech:large_cardboard_box[custom_data={CapturedEntity:{id:"minecraft:rabbit"},CapturedEntityDescId:"entity.minecraft.rabbit"}]',0.8),
            CreateItem.of('minecraft:golden_carrot',0.05),
            CreateItem.of('minecraft:rabbit',0.15),

        ],
        'create_biotech:empty_large_cardboard_box',
        [
            C.deploying('csd:incomplete_cardboard_box',['csd:incomplete_cardboard_box','minecraft:rabbit_hide']),
            C.deploying('csd:incomplete_cardboard_box',['csd:incomplete_cardboard_box','minecraft:rabbit_foot']),
            C.deploying('csd:incomplete_cardboard_box',['csd:incomplete_cardboard_box','minecraft:carrot'])
        ]
    )
    .transitionalItem('csd:incomplete_cardboard_box')
    .loops(4)
    .id('csd:rabbit_deploying')
    //骷髅
    C.sequenced_assembly(
        [
            CreateItem.of('create_biotech:large_cardboard_box[custom_data={CapturedEntity:{id:"minecraft:skeleton"},CapturedEntityDescId:"entity.minecraft.skeleton"}]',0.9),
            CreateItem.of('create_biotech:large_cardboard_box[custom_data={CapturedEntity:{id:"minecraft:skeleton_horse"},CapturedEntityDescId:"entity.minecraft.skeleton_horse"}]',0.05),
            CreateItem.of('minecraft:skeleton_skull',0.05),

        ],
        'create_biotech:empty_large_cardboard_box',
        [
            C.deploying('csd:incomplete_cardboard_box',['csd:incomplete_cardboard_box','minecraft:bone']),
            C.deploying('csd:incomplete_cardboard_box',['csd:incomplete_cardboard_box','createsandustry:living_sand'])
        ]
    )
    .transitionalItem('csd:incomplete_cardboard_box')
    .loops(12)
    .id('csd:skeleton_deploying')
})
