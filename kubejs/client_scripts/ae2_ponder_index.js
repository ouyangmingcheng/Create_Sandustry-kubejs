Ponder.tags(event => {
    if (!Platform.isLoaded('ponderer') || !Platform.isLoaded('ae2')) return

    // 目录只登记代表物品，各物品的思索入口仍由场景脚本绑定
    const tag = 'ponderer:ae_components'
    event.add(tag, 'ae2:fluix_glass_cable')

    event.add(tag, 'ae2:drive')
    event.add(tag, 'ae2:item_storage_cell_1k')

    event.add(tag, 'ae2:1k_crafting_storage')
    event.add(tag, 'ae2:crafting_unit')
    event.add(tag, 'ae2:crafting_accelerator')
    event.add(tag, 'ae2:crafting_monitor')

    event.add(tag, 'ae2:spatial_io_port')
    event.add(tag, 'ae2:spatial_pylon')
    event.add(tag, 'ae2:spatial_storage_cell_2')
})
