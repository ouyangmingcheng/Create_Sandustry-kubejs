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

    function reveal(enemies) {
        for (let enemy of enemies) {
            if (enemy.isAlive() && !enemy.isRemoved()) {
                enemy.addEffect(new $MobEffectInstance($MobEffects.GLOWING, glowDuration))
            }
        }
    }

    PlayerEvents.tick(event => {
        const player = event.player
        if (player.isSpectator() || !player.isAlive()) return
        const level = player.serverLevel()
        if (Number(level.getLevelData().getGameTime()) % refreshInterval !== 0) return

        const raid = level.getRaidAt(player.blockPosition())
        const vanilla = raid != null && raid.isActive() && !raid.isOver()
        const enemies = global.csdDefense ? global.csdDefense.enemiesFor(player) : []
        if ((!vanilla && !enemies.length) || !wearsHorn(player)) return
        if (vanilla) reveal(raid.getAllRaiders().toArray())
        reveal(enemies)
    })
})()
