ServerEvents.recipes(event =>{

    const C = event.recipes.create
    const D = event.recipes.createdieselgenerators
    const Sl = event.shapeless
    const S = event.shaped
    const K = event.recipes.kaleidoscope_cookery
    const V =event.recipes.vintageimprovements
    const B = event.recipes.createcraftedbeginning

    //紫晶芯片
    C.mechanical_crafting(
        'csd:amethyst_integrated_circuit',
        [
            ' BAB ',
            'BDEDB'
        ],
        {
            A: 'createcraftedbeginning:amethyst_crystal_sheet',
            B: 'createaddition:capacitor',
            D: 'create:electron_tube',
            E: 'ae2:printed_silicon'
        }
    )
    //集成电路
    const incomplete = 'csd:incomplete_integrated_circuit'
    C.sequenced_assembly(
        'create:integrated_circuit',
        'csd:amethyst_integrated_circuit',
        [
            event.custom({
                type: 'createaddition:charging',
                ingredients: [{ item: incomplete }],
                results: [{ id: incomplete }],
                energy: 36000,
                max_charge_rate: 900
            }),
            event.custom({
                type: 'vintageimprovements:laser_cutting',
                ingredients: [{ item: incomplete }],
                results: [{ id: incomplete }],
                energy: 2000,
                max_charge_rate: 10
            }),
            C.deploying(incomplete, [incomplete, 'ae2:logic_processor']),
            C.deploying(incomplete, [incomplete, 'ae2:calculation_processor']),
            C.deploying(incomplete, [incomplete, 'ae2:engineering_processor']),
            event.recipes.createcraftedbeginning.gas_injection([incomplete],[incomplete],[{amount: 250,ingredient: {gas: 'createcraftedbeginning:energized_ultrawarm_air'}}])
        ]
    )
    .transitionalItem(incomplete)
    .loops(1)
    .id('csd:integrated_circuit')

    //处理器
    C.mechanical_crafting(
        'ae2:logic_processor',
        [
            ' A ',
            ' B ',
            ' C '
        ],
        {
            A: 'ae2:printed_silicon',
            B: 'minecraft:redstone',
            C: 'ae2:printed_logic_processor'
        }
    ).id("csd:logic_processor")
    C.mechanical_crafting(
        'ae2:calculation_processor',
        [
            ' A ',
            ' B ',
            ' C '
        ],
        {
            A: 'ae2:printed_calculation_processor',
            B: 'minecraft:redstone',
            C: 'ae2:printed_logic_processor'
        }
    ).id("csd:calculation_processor")
    C.mechanical_crafting(
        'ae2:engineering_processor',
        [
            ' A ',
            ' B ',
            ' C '
        ],
        {
            A: 'ae2:printed_engineering_processor',
            B: 'minecraft:redstone',
            C: 'ae2:printed_logic_processor'
        }
    ).id("csd:engineering_processor")
})
