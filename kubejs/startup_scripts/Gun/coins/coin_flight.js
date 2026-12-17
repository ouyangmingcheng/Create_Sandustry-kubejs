;(function registerCoinFlight() {
    const $Translatable = Java.loadClass('net.minecraft.network.chat.contents.TranslatableContents')
    const $SoulCoin = Java.loadClass('io.redspace.irons_artifice.entity.SoulfireCoin')
    const $Components = Java.loadClass('io.redspace.irons_artifice.data.ShotComponents')
    const $Sounds = Java.loadClass('net.minecraft.sounds.SoundEvents')
    const $TickPre = Java.loadClass('net.neoforged.neoforge.event.tick.EntityTickEvent$Pre')
    const $MoverType = Java.loadClass('net.minecraft.world.entity.MoverType')
    const $Bullet = Java.loadClass('io.redspace.irons_artifice.entity.Bullet')
    const $Dust = Java.loadClass('net.minecraft.core.particles.DustParticleOptions')
    const $Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
    const purple = new $Dust($Vec3.fromRGB24(0xBC62FF).toVector3f(), 1.0)
    const pendingTrail = 'csd.cursed_coin_pending_trail'
    const $Particles = Java.loadClass('net.minecraft.core.particles.ParticleTypes')
    const flame = $Particles.FLAME
    const spark = $Particles.ELECTRIC_SPARK
    const gold = global.csdFireCoins.goldParticle

    NativeEvents.onEvent($TickPre, event => {
        const entity = event.getEntity()
        if (entity instanceof $Bullet) {
            // 命中当刻仍在绘制来路，下一刻才开始弹射。独立替换该弹丸的轨迹。
            const trailParticle = entity.removeTag(pendingTrail) ? purple :
                entity.removeTag('csd.fire_coin_pending_trail') ? flame : null
            if (trailParticle) {
                // ParticleStack 初始化时要读取已注册的原模组粒子。
                const $ParticleStack = Java.loadClass('io.redspace.irons_artifice.data.ParticleStack')
                const trail = new $ParticleStack()
                if (entity.getTags().contains('csd.thunderfire_coin_redirected')) {
                    const $Lightning = Java.loadClass('io.redspace.irons_artifice.modifier.modifiers.ChainLightningModifier')
                    trail.add($Lightning.LIGHTNING_EMITTER.get())
                } else if (trailParticle === flame) {
                    trail.add(flame)
                    // 主粒子列表只会轮换显示，额外粒子才会提高同一段轨迹的密度。
                    const $Accent = Java.loadClass('io.redspace.irons_artifice.data.ParticleStack$ParticleAccent')
                    const stage = entity.getPersistentData().getInt('csd_fire_trail_stage')
                    const heat = 1 - Math.pow(0.72, stage - 1)
                    if (heat > 0) {
                        trail.addAccent(new $Accent(flame, heat))
                        trail.addAccent(new $Accent($Particles.SMALL_FLAME, heat * 0.8))
                    }
                } else trail.add(trailParticle)
                entity.getProfile().components().set($Components.PARTICLE_TRAIL, trail)
            }
            return
        }
        if (!(entity instanceof $SoulCoin) || event.isCanceled()) return
        const coin = entity
        const level = coin.getLevel()
        const client = level.isClientSide()
        let particle
        if (client) {
            const name = coin.getCustomName()
            const contents = name && name.getContents()
            if (!(contents instanceof $Translatable)) return
            const key = String(contents.getKey())
            if (key === 'item.csd.cursed_coin.air') particle = purple
            else if (key === 'item.csd.blaze_coin_modifier.air') particle = flame
            else if (key === 'item.csd.thunderfire_coin_modifier.air') particle = spark
            else if (key === 'item.csd.goldfire_coin_modifier.air') particle = gold
            else return
        } else if (coin.getTags().contains('csd.cursed_coin')) particle = purple
        else if (coin.getTags().contains('csd.blaze_coin')) particle = flame
        else if (coin.getTags().contains('csd.thunderfire_coin')) particle = spark
        else if (coin.getTags().contains('csd.goldfire_coin')) particle = gold
        else return

        // SoulfireCoin.tick 在客户端沿途生成魂火，在服务端落地时再生成一次。
        // 沿用原有重力、碰撞、阻力和寿命，只替换这两处粒子。
        event.setCanceled(true)
        coin.baseTick()
        coin.setInvulnerable(coin.tickCount < 5)
        coin.setDeltaMovement(coin.getDeltaMovement().add(0, -coin.getGravity(), 0))
        coin.move($MoverType.SELF, coin.getDeltaMovement())
        coin.setDeltaMovement(coin.getDeltaMovement().scale(0.9))
        const y = coin.getY() + coin.getBbHeight() * 0.5
        if (client) {
            level.addParticle(particle, coin.getX(), y, coin.getZ(), 0, 0.02, 0)
        } else if (coin.onGround() || coin.tickCount >= 200) {
            level.sendParticles(particle, coin.getX(), y, coin.getZ(), 12, 0.15, 0.15, 0.15, 0.06)
            coin.playSound($Sounds.SOUL_ESCAPE.value(), 1, 1)
            coin.discard()
        }
    })
})()
