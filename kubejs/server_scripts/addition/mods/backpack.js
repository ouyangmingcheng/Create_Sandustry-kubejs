ServerEvents.recipes(event =>{
    const Sl = event.shapeless
    const S = event.shaped

    //女仆背包
    //背包转女仆背包
    Sl(
        'touhou_little_maid:maid_backpack_small',
        'sophisticatedbackpacks:backpack'
    ).id("csd:small_backpack_trans_manual_only")
    Sl(
        'touhou_little_maid:maid_backpack_middle',
        'sophisticatedbackpacks:copper_backpack'
    ).id("csd:middle_backpack_trans_manual_only")
    Sl(
        'touhou_little_maid:maid_backpack_big',
        'sophisticatedbackpacks:iron_backpack'
    ).id("csd:big_backpack_trans_manual_only")
    //升级女仆背包
    Sl(
        'touhou_little_maid:tank_backpack',
        [
            'touhou_little_maid:maid_backpack_middle',
            'sophisticatedbackpacks:tank_upgrade'
        ]
    ).id("csd:backpack_tank_upgrade_manual_only")
    Sl(
        'touhou_little_maid:furnace_backpack',
        [
            'touhou_little_maid:maid_backpack_middle',
            'sophisticatedbackpacks:smelting_upgrade'
        ]
    ).id("csd:backpack_smelting_upgrade_manual_only")
    Sl(
        'touhou_little_maid:crafting_table_backpack',
        [
            'touhou_little_maid:maid_backpack_middle',
            'sophisticatedbackpacks:crafting_upgrade'
        ]
    ).id("csd:backpack_crafting_upgrade_manual_only")

})