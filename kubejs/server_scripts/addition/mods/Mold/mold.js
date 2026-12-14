ServerEvents.recipes(event => {

    // 模具
    event.remove({ id: 'createdieselgenerators:cutting/bar_mold' })
    event.remove({ id: 'createdieselgenerators:cutting/chain_mold' })
    event.remove({ id: 'createdieselgenerators:cutting/bowl_mold' })
    event.remove({ id: 'createdieselgenerators:cutting/lines_mold' })

    // 空白模具 -> 柴油动力模具
    V.turning(
        [
            'createdieselgenerators:mold[createdieselgenerators:mold_type="createdieselgenerators:chain"]'
        ],
        ['csd:mold'],
        100
    )
    V.turning(
        [
            'createdieselgenerators:mold[createdieselgenerators:mold_type="createdieselgenerators:bowl"]'
        ],
        ['csd:mold'],
        100
    )
    V.turning(
        [
            'createdieselgenerators:mold[createdieselgenerators:mold_type="createdieselgenerators:lines"]'
        ],
        ['csd:mold'],
        100
    )
    V.turning(
        [
            'createdieselgenerators:mold[createdieselgenerators:mold_type="createdieselgenerators:bar"]'
        ],
        ['csd:mold'],
        100
    )

    // 金锭铸造
    D.casting(
        'minecraft:gold_ingot',
        'createdieselgenerators:bar',
        Fluid.of('csd:molten_gold', 125)
    )
    D.compression_molding(
        'minecraft:gold_ingot',
        'createdieselgenerators:bar',
        '10x minecraft:gold_nugget'
    )
    //屎铸模
    V.curving(
            'createdieselgenerators:mold[createdieselgenerators:mold_type="csd:poop"]',
            ['csd:mold'],
            100
        )
        .mode(5)
        .itemAsHead('poopsky:golden_poop')
        .headDamage(0)
        .id('kubejs:curving/golden_poop')
    
})
