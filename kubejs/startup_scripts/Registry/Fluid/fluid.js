//流体注册
StartupEvents.registry('fluid', event => {
    //熔融金
    event.create('csd:molten_gold', 'thick')
        .type(type => {
            type.descriptionId('fluid_type.csd.molten_gold')
                .temperature(1300)
                .lightLevel(12)
        })
        .stillTexture('csd:block/molten_gold_still')
        .flowingTexture('csd:block/molten_gold_flow')
        .tint(0xFFFFB000)
    
    //野生狗奶
    event.create('csd:eternal_cream', 'thick')
        .type(type => {
            type.descriptionId('fluid_type.csd.eternal_cream')
                .lightLevel(2)
        })
        .stillTexture('csd:block/eternal_cream_still')
        .flowingTexture('csd:block/eternal_cream_flow')
        .tint(0xFFFFFF)

    //液态虚空
    event.create('csd:liquid_void', 'thick')
        .type(type => {
            type.descriptionId('fluid_type.csd.liquid_void')
        })
        .stillTexture('csd:block/liquid_void_still')
        .flowingTexture('csd:block/liquid_void_flow')
        .tint(0xFFFFFFFF)
        .translucent()

    //流沙
    event.create('csd:quicksand', 'thick')
        .type(type => {
            type.descriptionId('fluid_type.csd.quicksand')

        })
        .stillTexture('csd:block/quicksand')
        .flowingTexture('csd:block/quicksand')
        .tint(0xFFDACFA3)
        .noBucket()
        .noBlock()
})

