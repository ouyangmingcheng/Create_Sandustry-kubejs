ServerEvents.recipes(event => {
    const incomplete = 'csd:incomplete_integrated_circuit'

    // 集成电路：充电 -> 激光切割 -> 安装琥珀金板 -> 安装坚固板 -> 注气
    event.custom({
        type: 'create:sequenced_assembly',
        ingredient: { item: 'csd:amethyst_integrated_circuit' },
        transitional_item: { id: incomplete },
        loops: 1,
        sequence: [
            {
                type: 'createaddition:charging',
                ingredients: [{ item: incomplete }],
                results: [{ id: incomplete }],
                energy: 36000,
                max_charge_rate: 900
            },
            {
                type: 'vintageimprovements:laser_cutting',
                ingredients: [{ item: incomplete }],
                results: [{ id: incomplete }],
                energy: 2000,
                max_charge_rate: 10
            },
            {
                type: 'create:deploying',
                ingredients: [
                    { item: incomplete },
                    { item: 'createaddition:electrum_sheet' }
                ],
                results: [{ id: incomplete }]
            },
            {
                type: 'create:deploying',
                ingredients: [
                    { item: incomplete },
                    { item: 'create:sturdy_sheet' }
                ],
                results: [{ id: incomplete }]
            },
            {
                type: 'createcraftedbeginning:gas_injection',
                ingredients: [{ item: incomplete }],
                gas_ingredients: [
                    {
                        amount: 250,
                        ingredient: {
                            gas: 'createcraftedbeginning:energized_ultrawarm_air'
                        }
                    }
                ],
                results: [{ id: incomplete }]
            }
        ],
        results: [{ id: 'create:integrated_circuit', count: 1 }]
    }).id('csd:integrated_circuit')
})
