ServerEvents.recipes(event => {
    
    const C = event.recipes.create
    const D = event.recipes.createdieselgenerators
    const Sl = event.shapeless
    const S = event.shaped
    const V =event.recipes.vintageimprovements
    const B = event.recipes.createcraftedbeginning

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
        'createbigcannons:guncotton',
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
})
