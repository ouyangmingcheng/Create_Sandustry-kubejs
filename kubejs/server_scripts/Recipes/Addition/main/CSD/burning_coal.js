ServerEvents.recipes(event =>{

    // 烈焰煤：分别注册工作台和搅拌配方
    event.shapeless(
        '3x csd:burning_coal',
        [
            '#minecraft:coals',
            '#minecraft:coals',
            '#minecraft:coals',
            'minecraft:lava_bucket'
        ]
    )
    .replaceIngredient({ item: 'minecraft:lava_bucket' }, 'minecraft:bucket')
    .id('csd:burning_coal_manual_only')
    C.mixing(
        'csd:burning_coal', 
        [
            Ingredient.of('#minecraft:coals'),
            Fluid.of('minecraft:lava',250)
        ]
    )
    .id('csd:mixing_burning_coal')

    //铁锭+烈焰煤=铸造铁
    C.compacting(
        'createbigcannons:cast_iron_ingot',
        [
            'minecraft:iron_ingot',
            'csd:burning_coal'
        ]
    ).id("csd:compacting_cast_iron_ingot")

    //铁锭+烈焰煤=钢锭
    event.remove({id:'createbigcannons:mixing/alloy_steel'})
    C.mixing(
        '2x createbigcannons:steel_ingot',
        [
            '2x minecraft:iron_ingot',
            'csd:burning_coal'
        ]
    )
    .heatRequirement("heated")
    .id("csd:mixing_steel_ingot")

    //火药+烈焰煤=火焰弹
    Sl(
        '2x minecraft:fire_charge',
        [
            '#c:gunpowders',
            'csd:burning_coal'
        ]
    ).id("csd:fire_charge")
    // 烈焰煤注入高能炽热空气，产出烈焰粉或灰烬
    C.sequenced_assembly(
        [
            CreateItem.of('minecraft:blaze_powder', 0.2),
            CreateItem.of('supplementaries:ash', 0.8)
        ],
        'csd:burning_coal',
        [
            event.custom({
                type: 'createcraftedbeginning:gas_injection',
                ingredients: [{ item: 'csd:overburning_coal' }],
                results: [{ id: 'csd:overburning_coal' }],
                gas_ingredients: [
                    { amount: 250, ingredient: { gas: 'createcraftedbeginning:energized_natural_air' } }
                ]
            }),
            event.custom({
                type: 'createcraftedbeginning:gas_injection',
                ingredients: [{ item: 'csd:overburning_coal' }],
                results: [{ id: 'csd:overburning_coal' }],
                gas_ingredients: [
                    { amount: 250, ingredient: { gas: 'createcraftedbeginning:energized_ultrawarm_air' } }
                ]
            })
        ]
    )
        .transitionalItem('csd:overburning_coal')
        .loops(1)
        .id('csd:blaze_powder_from_burning_coal')

    //木板+烈焰煤=营火
    C.sequenced_assembly(
        [
            'minecraft:campfire'
        ],
        '#minecraft:planks',
        [
            C.cutting('csd:incomplete_campfire','csd:incomplete_campfire'),
            C.deploying('csd:incomplete_campfire',['csd:incomplete_campfire','csd:burning_coal'])
        ]
    )
        .transitionalItem('csd:incomplete_campfire')
        .loops(1)
        .id("minecraft:campfire_sequenced_assembly")
})
