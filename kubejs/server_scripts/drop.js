// 珍珠加入钓鱼宝藏池，权重为 1，抽中时获得 1 颗。
LootJS.lootTables(event => {
    event.getLootTable('minecraft:gameplay/fishing/treasure')
        .firstPool()
        .addEntry(LootEntry.of('csd:pearl').withWeight(1).setCount(1))
})

// 仅给 prospector_raid.js 标记的淘金者和淘金者遗骸追加金币，沿用原版抢夺算法。
LootJS.lootTables(event => {
    for (let id of ['minecraft:entities/husk', 'minecraft:entities/skeleton']) {
        let pool = event.getLootTable(id).createPool()
        pool.getConditions().matchCustomCondition({
            condition: 'minecraft:entity_properties',
            entity: 'this',
            predicate: { nbt: '{Tags:["csd.prospector_raid"]}' }
        })
        pool.rolls(1).addEntry(LootEntry.of('jackseconomy:dollar_bill')
            .setCount({ min: 1, max: 2 })
            .applyEnchantmentBonus({ min: 0, max: 1 }))
    }
})
