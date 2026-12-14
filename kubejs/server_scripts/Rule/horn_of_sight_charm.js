;(function registerHornOfSightCharm() {
    if (!Platform.isLoaded('illagerinvasion') || !Platform.isLoaded('kubejs_curios')) return

    const $MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')
    const $MobEffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
    const hornId = 'illagerinvasion:horn_of_sight'
    const refreshInterval = 10
    const glowDuration = 20

    function wearsHorn(player) {
        if (player.getEntityCuriosRegistrySlots().isEmpty()) return false
        const equipped = player.getEquippedCurios()
        for (let slot = 0; slot < equipped.getSlots(); slot++) {
            if (equipped.getStackInSlot(slot).id === hornId) return true
        }
        return false
    }

    PlayerEvents.tick(event => {
        const player = event.player
        if (player.isSpectator()) return
        const level = player.serverLevel()
        if (Number(level.getLevelData().getGameTime()) % refreshInterval !== 0) return

        const raid = level.getRaidAt(player.blockPosition())
        if (raid == null || !raid.isActive() || raid.isOver() || !wearsHorn(player)) return

        // 只刷新这场袭击的成员，也会覆盖之后生成的波次。
        for (const raider of raid.getAllRaiders().toArray()) {
            if (raider.isAlive() && !raider.isRemoved()) {
                raider.addEffect(new $MobEffectInstance($MobEffects.GLOWING, glowDuration))
            }
        }
    })
})()
