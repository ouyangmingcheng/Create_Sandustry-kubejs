StartupEvents.postInit(() => {
    const $PlayerTickPre = Java.loadClass('net.neoforged.neoforge.event.tick.PlayerTickEvent$Pre')
    const $PlayerTickPost = Java.loadClass('net.neoforged.neoforge.event.tick.PlayerTickEvent$Post')
    const $ServerPlayer = Java.loadClass('net.minecraft.server.level.ServerPlayer')
    const $Long = Java.loadClass('java.lang.Long')
    const $PoAttachments = Java.loadClass('com.altnoir.poopsky.init.PoAttachments')
    const $PoEffects = Java.loadClass('com.altnoir.poopsky.init.PoEffects')
    const $ToiletUtil = Java.loadClass('com.altnoir.poopsky.impl.util.ToiletUtil')

    const goldenPoop = Item.getItem('poopsky:golden_poop')
    const hydraulicEngine = Item.getItem('csd:poop_hydraulic_engine')
    const playerPoopTime = $PoAttachments.POOP_TIME.get()
    const normalInterval = 20
    const acceleratedInterval = normalInterval / 2
    const originalPlayerTimes = new Map()

    function wearsCharm(player, charm) {
        return !player.getEntityCuriosRegistrySlots().isEmpty() && player.isCuriosEquipped(charm)
    }

    // 本次 tick 内，厕所排便和金粪便触发的排便共用 PoopSky 的冷却。
    NativeEvents.onEvent($PlayerTickPre, event => {
        const player = event.getEntity()
        if (!(player instanceof $ServerPlayer) || player.isPassenger()) return
        if (!player.isShiftKeyDown() || !player.hasData(playerPoopTime)) return
        const previous = player.getData(playerPoopTime)
        const last = Number(previous)
        const elapsed = Number(player.serverLevel().getLevelData().getGameTime()) - last
        if (last === 0 || elapsed < acceleratedInterval || elapsed >= normalInterval || !wearsCharm(player, hydraulicEngine)) return

        const shifted = last - acceleratedInterval
        originalPlayerTimes.set(player.getStringUuid(), { previous, shifted })
        player.setData(playerPoopTime, $Long.valueOf(String(shifted)))
    })

    NativeEvents.onEvent($PlayerTickPost, event => {
        const player = event.getEntity()
        if (!(player instanceof $ServerPlayer)) return
        const id = player.getStringUuid()
        const time = originalPlayerTimes.get(id)
        originalPlayerTimes.delete(id)
        try {
            if (player.isPassenger() || player.isSpectator() || !player.isShiftKeyDown()) return
            if (!wearsCharm(player, goldenPoop) || player.hasEffect($PoEffects.FECAL_INCONTINENCE)) return

            const spicy = player.hasEffect($PoEffects.INTESTINAL_SPASM)
            $ToiletUtil.playerToiletPoop(player.serverLevel(), player, spicy, false, 0.1, 0.5)
        } finally {
            // 本次没有排便时，撤销临时的冷却调整。
            if (time && Number(player.getData(playerPoopTime)) === time.shifted) {
                player.setData(playerPoopTime, time.previous)
            }
        }
    })
})
