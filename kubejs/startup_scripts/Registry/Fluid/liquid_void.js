// 液态虚空的接触效果。源头和流动的液态虚空共用同一个 FluidType。
StartupEvents.postInit(() => {
    const $EntityTickPost = Java.loadClass('net.neoforged.neoforge.event.tick.EntityTickEvent$Post')
    const $LivingEntity = Java.loadClass('net.minecraft.world.entity.LivingEntity')
    const $Player = Java.loadClass('net.minecraft.world.entity.player.Player')
    const $MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')
    const $EffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
    const $Particles = Java.loadClass('net.minecraft.core.particles.ParticleTypes')
    const $ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation')
    const voidType = Fluid.getType($ResourceLocation.parse('csd:liquid_void')).getFluidType()

    NativeEvents.onEvent($EntityTickPost, event => {
        const entity = event.getEntity()
        if (!(entity instanceof $LivingEntity)) return
        const depth = entity.getFluidTypeHeight(voidType)
        if (depth <= 0 || !entity.isAlive() || entity.isSpectator()) return
        const player = entity instanceof $Player
        if (player && entity.isCreative()) return

        const level = entity.getLevel()
        const client = level.isClientSide()
        // 玩家由本地客户端控制，其他生物由服务端控制。上浮、着地或骑乘时不下拉。
        if ((player ? entity.isLocalPlayer() : !client) && !entity.onGround() && !entity.isPassenger()) {
            const motion = entity.getDeltaMovement()
            const dy = motion.y()
            if (dy <= 0 && dy > -0.06) {
                entity.setDeltaMovement(motion.add(0, Math.max(-0.012, -0.06 - dy), 0))
            }
        }

        if (client) {
            // 粒子从四周向浸入处收拢，只在客户端生成。
            if (entity.tickCount % 5 === 0) {
                const angle = Math.random() * 2 * Math.PI
                const radius = entity.getBbWidth() * 0.5 + 0.45
                const y = entity.getY() + Math.min(depth, entity.getBbHeight()) * 0.8
                level.addParticle($Particles.PORTAL, entity.getX(), y, entity.getZ(),
                    Math.cos(angle) * radius, 0.3 + Math.random() * 0.5, Math.sin(angle) * radius)
            }
            return
        }

        // 离开液面后让效果自行消退，避免清除其他来源的药水效果。
        if (entity.tickCount % 10 !== 0) return
        entity.addEffect(new $EffectInstance($MobEffects.MOVEMENT_SLOWDOWN, 25, 0, false, false, true))
        if (entity.isEyeInFluidType(voidType)) {
            entity.addEffect(new $EffectInstance($MobEffects.DARKNESS, 60, 0, false, false, true))
        }
    })
})
