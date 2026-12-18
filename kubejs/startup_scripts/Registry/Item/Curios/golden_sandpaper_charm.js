StartupEvents.postInit(() => {
    const $UseItemTick = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingEntityUseItemEvent$Tick')
    const $ServerPlayer = Java.loadClass('net.minecraft.server.level.ServerPlayer')
    const $FakePlayer = Java.loadClass('net.neoforged.neoforge.common.util.FakePlayer')
    const $SandPaperItem = Java.loadClass('com.simibubi.create.content.equipment.sandPaper.SandPaperItem')
    const $CreateComponents = Java.loadClass('com.simibubi.create.AllDataComponents')
    const goldenSandpaper = Item.getItem('csd:golden_sandpaper')

    NativeEvents.onEvent($UseItemTick, event => {
        const player = event.getEntity()
        if (!(player instanceof $ServerPlayer) || player instanceof $FakePlayer) return

        // Create 在开始使用砂纸之后才写入待打磨物品，因此在使用过程中检查数据组件。
        const stack = event.getItem()
        if (!(stack.getItem() instanceof $SandPaperItem) || !stack.has($CreateComponents.SAND_PAPER_POLISHING)) return

        const duration = event.getDuration()
        if (duration <= 1) return

        const inventory = CuriosApi.getCuriosInventory(player)
        if (inventory.isPresent() && inventory.get().isEquipped(goldenSandpaper)) {
            // 每 tick 额外减少 1 tick，走原版使用完成流程。
            event.setDuration(duration - 1)
        }
    })
})
