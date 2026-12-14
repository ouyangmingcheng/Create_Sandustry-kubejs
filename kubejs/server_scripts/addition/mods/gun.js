ServerEvents.recipes(event => {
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

    // 诅咒硬币
    event.shapeless('csd:cursed_coin', [
        'irons_artifice:soulfire_coin_modifier',
        'jackseconomy:ten_dollar_bill',
        'minecraft:echo_shard'
    ]).id('csd:cursed_coin')
    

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
    event.shaped('irons_artifice:singularity_charge_modifier', [
    ' AB',
    'ACA',
    'BA '
], {
    'A': 'csd:charged_amethyst_shard',
    'B': 'irons_artifice:blackpowder',
    'C': 'ae2:singularity'
}).id("csd:singularity_charge_modifier")

    //抓钩配件
    event.remove({ output: 'irons_artifice:hook_shot_modifier' })
    event.shaped('irons_artifice:hook_shot_modifier', [
    'AAB',
    ' CA',
    'C A'
], {
    'A': 'create:iron_sheet',
    'B': 'irons_artifice:bullet',
    'C': 'create:minecart_coupling'
}).id("csd:hook_shot_modifier")
})
