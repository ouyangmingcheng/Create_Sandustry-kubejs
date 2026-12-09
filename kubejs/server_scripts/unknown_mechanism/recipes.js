ServerEvents.recipes(event => {
    const create = event.recipes.create
    const states = global.unknownMechanismStates
    const transitional = 'csd:incomplete_unknown_mechanism'
    const consumeBrassHand = true

    if (Platform.isLoaded('create_biotech')) {
        create.sequenced_assembly(
            states.map(id => CreateItem.of(id, 1)),
            'create_biotech:butter_cat_engine',
            [create.deploying(transitional, [transitional,'csd:crushed_wheel' ])]
        ).transitionalItem(transitional).loops(3).id('csd:unknown_mechanism/assembly')
    }

    for (let index = 0; index < states.length; index++) {
        let nextState = states[(index + 1) % states.length]
        let observation = index < 2 ? 'minecraft:redstone' : 'minecraft:glowstone_dust'
        let recipe = create.deploying([nextState, observation], [states[index], 'create:brass_hand'])
        if (!consumeBrassHand) recipe.keepHeldItem()
        recipe.id('csd:unknown_mechanism/observe_' + states[index].slice(-1))
    }
    //粉碎轮粉碎粉碎轮
    create.crushing(
        'csd:crushed_wheel',
        'create:crushing_wheel'
    ).id("csd:crushed_wheel")

    //粉碎轮配方
    event.remove({id:'create:mechanical_crafting/crushing_wheel'})
    create.mechanical_crafting(
        'create:crushing_wheel', 
        [
            ' AAA ',
            'AABAA',
            'ABBBA',
            'AABAA',
            ' AAA '
        ], 
        {
            A: 'create:andesite_alloy',
            B: '#minecraft:planks'
        }).id("create:mechanical_crafting/crushing_wheel")

})
