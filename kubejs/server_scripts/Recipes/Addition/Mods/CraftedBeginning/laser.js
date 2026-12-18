ServerEvents.recipes(event =>{
    //激光发射器
    event.remove({id:'createcraftedbeginning:crafting/opticalpower/laser_emitter'})
    event.custom(
                    {
            "type": "minecraft:crafting_shaped",
            "pattern": [
                "IGI",
                "CAC",
                "IEI"
            ],
            "key": {
                "I": {
                "tag": "c:plates/iron"
                },
                "G": {
                "tag": "c:glass_blocks/tinted"
                },
                "C": {
                "tag": "c:plates/copper"
                },
                "A": {
                "item": "csd:amethyst_integrated_circuit"
                },
                "E": {
                "item": "createcraftedbeginning:amethyst_crystal_sheet"
                }
            },
            "result": {
                "count": 1,
                "id": "createcraftedbeginning:laser_emitter"
            }
        }
    ).id("csd:laser_emitter")
})