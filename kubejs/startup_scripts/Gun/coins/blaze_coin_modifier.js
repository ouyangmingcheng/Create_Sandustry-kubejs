;(function registerBlazeCoin() {
    const fire = global.csdFireCoins
    const key = 'item.csd.blaze_coin_modifier.'
    const coinTag = 'csd.blaze_coin'
    const comboTicks = 60
    const maxCombo = 5
    const $WeakHashMap = Java.loadClass('java.util.WeakHashMap')
    const $Impact = Java.loadClass('io.redspace.irons_artifice.api.BulletImpactEvent')
    const $Priority = Java.loadClass('net.neoforged.bus.api.EventPriority')
    const $Coin = Java.loadClass('io.redspace.irons_artifice.entity.SoulfireCoin')
    const $EntityHit = Java.loadClass('net.minecraft.world.phys.EntityHitResult')
    const $Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
    const $Particles = Java.loadClass('net.minecraft.core.particles.ParticleTypes')
    const $Sounds = Java.loadClass('io.redspace.irons_artifice.registry.IronsArtificeSounds')
    const $Source = Java.loadClass('net.minecraft.sounds.SoundSource')
    const combos = new $WeakHashMap()

    fire.register('csd:blaze_coin_modifier', ['direct', 'launch', 'damage', 'combo'],
        count => Math.min(1, count * 0.5), launch, true)

    function launch(level, target, velocity) {
        // 随机旋转三个扇区，再独立扰动方向、水平速度和高度，避免三枚挤在一起。
        const random = level.getRandom()
        const rotation = random.nextDouble() * Math.PI * 2
        for (let i = 0; i < 3; i++) {
            let angle = rotation + i * Math.PI * 2 / 3 + (random.nextDouble() - 0.5) * 1.2
            let speed = 0.19 + random.nextDouble() * 0.23
            let lift = 0.5 + random.nextDouble() * 0.34
            let coin = $Coin.launchSoul(level, target, velocity)
            coin.addTag(coinTag)
            coin.setCustomName(Text.translate(key + 'air'))
            coin.setCustomNameVisible(false)
            coin.setDeltaMovement(new $Vec3(Math.cos(angle) * speed, lift, Math.sin(angle) * speed))
            coin.hasImpulse = true
        }
        const pos = target.getEyePosition()
        level.playSound(null, pos.x, pos.y, pos.z, $Sounds.SOULFIRE_COIN_HIT.get(), $Source.NEUTRAL, 1, 1.1)
        level.sendParticles($Particles.FLAME, pos.x, pos.y, pos.z, 12, 0.2, 0.2, 0.2, 0.05)
    }

    // 只有直接射中的烈火硬币累积连击。弹射后穿过其他硬币，留给下一发。
    NativeEvents.onEvent($Priority.HIGH, $Impact, event => {
        if (event.isCanceled()) return
        const hit = event.getRayTraceResult()
        if (!(hit instanceof $EntityHit)) return
        const coin = hit.getEntity()
        if (!(coin instanceof $Coin) || coin.getLevel().isClientSide()) return
        const bullet = event.getBullet()
        if (bullet.getTags().contains(fire.thunder)) return
        if (!coin.getTags().contains(coinTag) && !bullet.getTags().contains(fire.blaze)) return
        event.setCanceled(true)
        const player = bullet.getOwner()
        if (!fire.available(coin) || !fire.validPlayer(player) || fire.redirected(bullet)) {
            bullet.markPierced(coin)
            return
        }

        const previous = combos.get(player)
        const now = player.tickCount
        const combo = previous && now - previous.tick <= comboTicks ? Math.min(maxCombo, previous.combo + 1) : 1
        combos.put(player, { tick: now, combo: combo })
        const multiplier = 1.5 + (combo - 1) * 0.5
        fire.begin(bullet, fire.blaze, multiplier, (level, projectile, result, target) => {
            fire.ignite(level, target, 0.5)
        })
        fire.bounce(event, coin, coin.findRedirectTarget(player), combo)
        player.displayClientMessage(Text.translate(key + 'streak', String(combo), String(multiplier)), true)
    })
})()
