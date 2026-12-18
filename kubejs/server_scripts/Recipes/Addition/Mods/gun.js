ServerEvents.recipes(event => {
    // 仅移除模组自带的整枪配方，保留其他来源的同产物配方
    for (const id of [
        'irons_artifice:flintlock',
        'irons_artifice:musket',
        'irons_artifice:blunderbuss',
        'irons_artifice:blackpowder_revolver',
        'irons_artifice:six_shooter',
        'irons_artifice:arquebus',
        'irons_artifice:clockwork_rifle'
    ]) {
        event.remove({ id: id })
    }

    //燧发枪
    C.mechanical_crafting(
        'irons_artifice:flintlock', 
        [
            ' ABB',
            'CD  '
        ], 
        {
            A: 'create:iron_sheet',
            B: 'csd:gun_barrel',
            C: 'csd:gun_stock',
            D: 'csd:firing_mechanism'
        }
    ).id("irons_artifice:flintlock")

    //六发左轮
    S(
        'irons_artifice:six_shooter', 
        [
            '   ',
            'EAB',
            'CD '
        ], 
        {
            'A': 'csd:revolver_cylinder',
            'B': 'csd:gun_barrel',
            'C': 'csd:gun_stock',
            'D': 'csd:firing_mechanism',
            'E': 'irons_artifice:mechanical_components'
        }
    ).id("irons_artifice:six_shooter")

    //黑火药左轮
    S(
        'irons_artifice:blackpowder_revolver', 
        [
            '   ',
            'ABC',
            'DE '
        ], 
        {
            'A': 'irons_artifice:blackpowder',
            'B': 'csd:revolver_cylinder',
            'C': 'csd:gun_barrel',
            'D': 'csd:gun_stock',
            'E': 'csd:firing_mechanism'
        }
    ).id("irons_artifice:blackpowder_revolver")

    //双管雷铳
    C.mechanical_crafting(
        'irons_artifice:blunderbuss', 
        [
            ' ABCC',
            'DEBCC'
        ], 
        {
            A: 'irons_artifice:simple_mechanical_components',
            B: 'create:iron_sheet',
            C: 'csd:gun_barrel',
            D: 'csd:gun_stock',
            E: 'csd:firing_mechanism'
        }
    ).id("irons_artifice:blunderbuss")

    //滑膛枪
    C.mechanical_crafting(
        'irons_artifice:musket', 
        [
            ' ABCCC',
            'D E   '
        ], 
        {
            A: 'irons_artifice:simple_mechanical_components',
            B: 'create:iron_sheet',
            C: 'csd:gun_barrel',
            D: 'csd:gun_stock',
            E: 'csd:firing_mechanism'
        }
    ).id("irons_artifice:musket")

    //火绳枪
    C.mechanical_crafting(
        'irons_artifice:arquebus', 
        [
            ' ABCCC',
            'DE    '
        ], {
            A: 'irons_artifice:mechanical_components',
            B: 'create:iron_sheet',
            C: 'csd:gun_barrel',
            D: 'csd:gun_stock',
            E: 'csd:firing_mechanism'
        }
    ).id("irons_artifice:arquebus")

    //发条步枪
    C.mechanical_crafting(
        'irons_artifice:clockwork_rifle', 
        [
            ' ABCC',
            'DEF  '
        ], 
        {
            A: 'irons_artifice:clockwork_components',
            B: 'create:brass_sheet',
            C: 'csd:gun_barrel',
            D: 'csd:gun_stock',
            E: 'minecraft:netherite_ingot',
            F: 'csd:firing_mechanism'
        }
    ).id("irons_artifice:clockwork_rifle")

    // 枪械零件，在车床上选择产物
    V.turning(['csd:revolver_cylinder'], ['createbigcannons:steel_ingot'], 100)
        .id('csd:turning/revolver_cylinder')
    V.turning(['csd:gun_barrel'], ['createbigcannons:steel_ingot'], 100)
        .id('csd:turning/gun_barrel')

    // 枪托
    C.cutting('csd:gun_stock', 'create:andesite_casing')
        .id('csd:cutting/gun_stock')

    // 击发装置
    const incomplete = 'csd:incomplete_firing_mechanism'
    C.sequenced_assembly(
        [
            CreateItem.of('csd:firing_mechanism',1)
        ], 
        '#c:plates/iron', 
        [
            C.deploying(incomplete, [incomplete, 'create:precision_mechanism']),
            C.deploying(incomplete, [incomplete, 'create:brass_sheet']),
            C.deploying(incomplete, [incomplete, 'simulated:spring'])
        ]
    )
        .transitionalItem(incomplete)
        .loops(2)
        .id('csd:sequenced_assembly/firing_mechanism')

    // 屎包蛆弹改装件
    event.shaped(
        'csd:poop_bullet', 
        [
            ' A ',
            'ABA',
            'BCB'
        ], 
        {
            'A': 'poopsky:maggots_block',
            'B': 'csd:poop_ingot',
            'C': 'irons_artifice:blackpowder'
        }
    )
        .id('csd:poop_bullet')

    // 用创造烈焰蛋糕升级燃烧配件
    event.shapeless('csd:creative_blaze_cake_modifier', [
        'irons_artifice:incendiary_tip_modifier',
        'create:creative_blaze_cake'
    ]).id('csd:creative_blaze_cake_modifier')

    // 烈火硬币
    event.smoking('csd:blaze_coin_modifier', 
    ['irons_artifice:soulfire_coin_modifier'])
    .id('csd:blaze_coin_modifier')

    // 诅咒硬币
    event.shaped(
        'csd:cursed_coin', 
        [
            '   ',
            'ABA',
            '   '
        ], 
        {
            'A': 'jackseconomy:ten_dollar_bill',
            'B': 'minecraft:ender_eye'
        }
    ).id('csd:cursed_coin')
    

    //黑火药配方 红石->硝粉
    event.replaceInput(
        { id: 'irons_artifice:blackpowder' },
        'minecraft:redstone',
        'createbigcannons:nitropowder'
    )
    //弹药箱
    event.remove({id:'irons_artifice:bullet_box'})
    S(
        'irons_artifice:bullet_box',
        [
            ' A ',
            ' B '
        ],
        {
            A: '#create:toolboxes',
            B: 'irons_artifice:bullet'
        }
    ).id("csd:bullet_box")
    //子弹
    event.remove({output:'irons_artifice:bullet'})
    C.sequenced_assembly(
        [
            CreateItem.of('2x irons_artifice:bullet',0.7),
            CreateItem.of('create:iron_sheet',0.3),
        ],
        '#c:plates/iron',
        [
            C.cutting('csd:incomplete_bullet','csd:incomplete_bullet'),
            C.deploying('csd:incomplete_bullet',['csd:incomplete_bullet','irons_artifice:blackpowder']),
            C.deploying('csd:incomplete_bullet',['csd:incomplete_bullet',Ingredient.of('#c:ingots/iron')]),
        ]
    )
    .loops(1)
    .transitionalItem('csd:incomplete_bullet')
    .id("csd:bullet_iron")

    C.sequenced_assembly(
        CreateItem.of('6x irons_artifice:bullet',1),
        'create:brass_sheet',
        [
            C.cutting('csd:incomplete_bullet','csd:incomplete_bullet'),
            C.deploying('csd:incomplete_bullet',['csd:incomplete_bullet','createbigcannons:guncotton']),
            C.deploying('csd:incomplete_bullet',['csd:incomplete_bullet',Ingredient.of('#c:ingots/brass')]),
        ]
    )
    .loops(1)
    .transitionalItem('csd:incomplete_bullet')
    .id("csd:bullet_brass")

    // 火棉
    event.remove({ id: 'createbigcannons:mixing/guncotton' })
    B.chilled_mixing(
        ['createbigcannons:guncotton'],
        [
            'create:pulp',
            'createbigcannons:nitropowder',
            Fluid.of('vintageimprovements:sulfuric_acid', 250)
        ]
    )
    
    .id('createbigcannons:chilled_mixing/guncotton')


    //奇点配件
    event.remove({ output: 'irons_artifice:singularity_charge_modifier' })
    event.shaped(
        'irons_artifice:singularity_charge_modifier', 
        [
            ' AB',
            'ACA',
            'BA '
        ], 
        {
            'A': 'csd:charged_amethyst_shard',
            'B': 'irons_artifice:blackpowder',
            'C': 'ae2:singularity'
        }
    ).id("csd:singularity_charge_modifier")

    //抓钩配件
    event.remove({ output: 'irons_artifice:hook_shot_modifier' })
    event.shaped(
        'irons_artifice:hook_shot_modifier', 
        [
            'AAB',
            ' CA',
            'C A'
        ], 
        {
            'A': 'create:iron_sheet',
            'B': 'irons_artifice:bullet',
            'C': 'create:minecart_coupling'
        }
    ).id("csd:hook_shot_modifier")

    //精准刺刀
    event.shaped(
        'csd:precision_bayonet_attachment_modifier',
        [' G ', ' B ', ' S '],
        {
            'G': 'minecraft:gold_ingot',
            'B': 'irons_artifice:bayonet_attachment_modifier',
            'S': 'minecraft:spyglass'
        }
    ).id("csd:precision_bayonet_attachment_modifier")

    //迅捷刺刀
    event.shaped(
        'csd:swift_bayonet_attachment_modifier', 
        [
            ' A ',
            ' B ',
            '   '
        ], 
        {
            'A': 'minecraft:breeze_rod',
            'B': 'irons_artifice:bayonet_attachment_modifier'
        }
    ).id("csd:swift_bayonet_attachment_modifier")
    //闪电刺刀
    event.shaped(
        'csd:lightning_bayonet_attachment_modifier', 
        [
            ' A ',
            ' B ',
            '   '
        ], 
        {
            'A': 'minecraft:lightning_rod',
            'B': 'csd:swift_bayonet_attachment_modifier'
        }
    ).id("csd:lightning_bayonet_attachment_modifier")
})
