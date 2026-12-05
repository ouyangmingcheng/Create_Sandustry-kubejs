StartupEvents.postInit(() => {
    const $PlayerTickPre = Java.loadClass('net.neoforged.neoforge.event.tick.PlayerTickEvent$Pre')
    const $PlayerTickPost = Java.loadClass('net.neoforged.neoforge.event.tick.PlayerTickEvent$Post')
    const $ServerPlayer = Java.loadClass('net.minecraft.server.level.ServerPlayer')
    const $Long = Java.loadClass('java.lang.Long')
    const $PoAttachments = Java.loadClass('com.altnoir.poopsky.init.PoAttachments')

    const goldenPoop = Item.getItem('poopsky:golden_poop')
    const playerPoopTime = $PoAttachments.POOP_TIME.get()
    const normalInterval = 20
    const acceleratedInterval = normalInterval / 2
    const originalPlayerTimes = new Map()

    function wearsGoldenPoop(entity) {
        const inventory = CuriosApi.getCuriosInventory(entity)
        return inventory.isPresent() && inventory.get().isEquipped(goldenPoop)
    }

    // 只在玩家本次 tick 中提前冷却。仍由厕所自己的方块逻辑检测位置并结算。
    NativeEvents.onEvent($PlayerTickPre, event => {
        const player = event.getEntity()
        if (!(player instanceof $ServerPlayer) || player.isPassenger()) return
        if (!player.isShiftKeyDown() || !player.hasData(playerPoopTime)) return
        const previous = player.getData(playerPoopTime)
        const last = Number(previous)
        const elapsed = Number(player.level().getGameTime()) - last
        if (last === 0 || elapsed < acceleratedInterval || elapsed >= normalInterval || !wearsGoldenPoop(player)) return

        const shifted = last - acceleratedInterval
        originalPlayerTimes.set(String(player.getUUID()), { previous, shifted })
        player.setData(playerPoopTime, $Long.valueOf(String(shifted)))
    })

    NativeEvents.onEvent($PlayerTickPost, event => {
        const player = event.getEntity()
        if (!(player instanceof $ServerPlayer)) return
        const id = String(player.getUUID())
        const time = originalPlayerTimes.get(id)
        if (!time) return

        originalPlayerTimes.delete(id)
        if (Number(player.getData(playerPoopTime)) === time.shifted) {
            player.setData(playerPoopTime, time.previous)
        }
    })
})
