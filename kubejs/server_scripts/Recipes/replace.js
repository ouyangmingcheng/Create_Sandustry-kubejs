//替代\统一物品

ServerEvents.recipes(event => {
    //森罗和机械动力的面团统一
    event.remove({output:'create:dough'})
    event.replaceInput({},'create:dough','kaleidoscope_cookery:raw_dough')
    event.replaceInput({},'kaleidoscope_cookery:flour','create:wheat_flour')
    event.replaceOutput({},'kaleidoscope_cookery:flour','create:wheat_flour')
    // 用航空学弹簧统一替换经典改进铁弹簧的配方输入和输出。
    event.replaceInput({}, 'vintageimprovements:iron_spring', 'simulated:spring')
    event.replaceOutput({}, 'vintageimprovements:iron_spring', 'simulated:spring')
})

ServerEvents.tags('item', event => {
    // 兼容使用弹簧标签的配方。
    const springTags = ['vintageimprovements:springs', 'vintageimprovements:springs/iron']
    springTags.forEach(tag => {
        event.remove(tag, 'vintageimprovements:iron_spring')
        event.add(tag, 'simulated:spring')
    })
})
