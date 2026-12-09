// 集中管理 JEI 等配方查看器中的配方和物品隐藏规则。
// 这些规则只影响查看器显示，不会删除实际配方或物品注册。

// 隐藏配方：传入配方 ID，物品本身仍可在查看器中显示。
RecipeViewerEvents.removeRecipes(event => {
    if (Platform.isLoaded('create_biotech')) {
        // 生物科技：唤魔者附魔室的「强运」附魔配方。
        event.remove(['create_biotech:evoker_enchanting_chamber/jackseconomycompat_strong_fortune'])
    }

    event.remove([
        // 机械动力：整合包流沙桶的注液、排液配方。
        'create:fill_minecraft_bucket_with_csd_quicksand',
        'create:empty_csd_quicksand_bucket_of_csd_quicksand'
    ])
})

// 隐藏物品：传入物品 ID，从查看器的物品列表中移除。
RecipeViewerEvents.removeEntries('item', event => {
    event.remove([
        // 森罗物语面粉：配方已统一使用机械动力小麦粉。
        'kaleidoscope_cookery:flour',

        // 机械动力面团：配方已统一使用森罗物语生面团。
        'create:dough',

        // 经典改进铁弹簧：配方已统一使用 航空学弹簧。
        'vintageimprovements:iron_spring'
    ])
})
