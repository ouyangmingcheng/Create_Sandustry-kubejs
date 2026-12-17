//基础物品注册
StartupEvents.registry('item', event =>{
    //砂纸
    event.create('csd:iron_sandpaper','create:sandpaper')
    event.create('csd:golden_sandpaper','create:sandpaper')
        .tag('curios:charm')
    //构件
    event.create('csd:waste_mechanism').texture('csd:item/void_mechanism')
    event.create('csd:incomplete_void_mechanism','create:sequenced_assembly')
    event.create('csd:useless_mechanism')
    event.create('csd:incomplete_useless_mechanism','create:sequenced_assembly')
    // 污秽构件本体在 Gun/ominous_mechanism.js 中注册为改装件。
    event.create('csd:incomplete_ominous_mechanism','create:sequenced_assembly')
    //序列组装中间产物
    event.create('csd:incomplete_cardboard_box','create:sequenced_assembly')
    event.create('csd:incomplete_cardboard_box_captured','create:sequenced_assembly')
    event.create("csd:incomplete_mini_phantom","create:sequenced_assembly")
    event.create("csd:incomplete_warp_stone","create:sequenced_assembly")
    event.create("csd:incomplete_token","create:sequenced_assembly")
    event.create("csd:incomplete_rainbow_toilet","create:sequenced_assembly")
    event.create("csd:incomplete_gacha_machine","create:sequenced_assembly")
    event.create("csd:incomplete_potato_server","create:sequenced_assembly")
    event.create("csd:incomplete_bullet","create:sequenced_assembly")
    event.create("csd:incomplete_firing_mechanism","create:sequenced_assembly")
    event.create("csd:incomplete_campfire","create:sequenced_assembly")
    event.create("csd:creative_blaze_cake_base","create:sequenced_assembly")
    //枪械零件
    event.create("csd:gun_barrel")
    event.create("csd:gun_stock")
    event.create("csd:revolver_cylinder")
    event.create("csd:firing_mechanism")
    //普通物品
    event.create("csd:bar_of_baba_meat")
    event.create("csd:charged_amethyst_shard")
    event.create("csd:pearl")
    event.create('csd:mold')
    event.create("csd:poop_ingot")
    event.create("csd:poop_hydraulic_engine")
        .tag('curios:charm')
    event.create("csd:golden_maggot")
        .tag('curios:charm')
    event.create("csd:golden_egg")
    event.create("csd:golden_cat")
    event.create("csd:glass_batch")
    event.create("csd:amethyst_integrated_circuit")
    event.create("csd:crushed_wheel")     
    event.create("csd:smouldering_flame")     
    event.create("csd:kindled_flame")
        .texture('minecraft:block/campfire_fire')     
    event.create("csd:seething_flame")  
        .texture('minecraft:block/soul_campfire_fire')   
    event.create("csd:fading_flame")     
    event.create("csd:eternal_flour")     
    //序列组装（完整）
    event.create("csd:golden_phi")
    event.create("csd:incomplete_golden_phi","create:sequenced_assembly")
    // 金鲸在 Gun/seekdeep.js 中注册为改装件。
    event.create("csd:incomplete_seekdeep","create:sequenced_assembly")
    event.create("csd:burning_coal").burnTime(6400)
    event.create("csd:overburning_coal", "create:sequenced_assembly")
    event.create("create:precision_mechanism_0.3.2")
    event.create("create:clockwork_component", "create:sequenced_assembly")

    
    
    //锻造模板
    event.create("csd:plant_downgrade_smithing_template","smithing_template")
        .appliesTo("植物卡片")
        .addAppliesToSlotIcon("csd:item/plant_card_slot")
        .appliesToSlotDescription("放入植物卡片")
        .ingotIcon()
        .ingredients("粪便锭")
        .ingredientsSlotDescription("放入粪便锭")
    event.create("csd:plant_upgrade_smithing_template","smithing_template")
        .appliesTo("植物卡片")
        .addAppliesToSlotIcon("csd:item/plant_card_slot")
        .appliesToSlotDescription("放入植物卡片")
        .ingotIcon()
        .ingredients("阳光锭")
        .ingredientsSlotDescription("放入阳光锭")

    
    
    //集成电路
    event.create("create:integrated_circuit")
        .texture('create:item/integrated_circuit')
    event.create("csd:incomplete_integrated_circuit","create:sequenced_assembly")
})




