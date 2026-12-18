StartupEvents.postInit(() => {
    const $Applicable = Java.loadClass('net.neoforged.neoforge.event.entity.living.MobEffectEvent$Applicable')
    const $Result = Java.loadClass('net.neoforged.neoforge.event.entity.living.MobEffectEvent$Applicable$Result')
    const $Priority = Java.loadClass('net.neoforged.bus.api.EventPriority')
    const $CurioChange = Java.loadClass('top.theillusivec4.curios.api.event.CurioChangeEvent')
    const $ServerPlayer = Java.loadClass('net.minecraft.server.level.ServerPlayer')
    const $Maid = Java.loadClass('com.github.tartaricacid.touhoulittlemaid.entity.passive.EntityMaid')
    const $Effects = Java.loadClass('net.minecraft.world.effect.MobEffects')

    const goldenMaggot = 'csd:golden_maggot'
    const blockedEffects = [$Effects.BLINDNESS, $Effects.CONFUSION, $Effects.HUNGER, $Effects.DARKNESS, $Effects.POISON]

    function isSupportedWearer(entity) {
        return entity instanceof $ServerPlayer || (entity instanceof $Maid && !entity.getLevel().isClientSide())
    }

    function isGoldenMaggot(stack) {
        return stack.id === goldenMaggot
    }

    function wearsGoldenMaggot(entity) {
        if (entity.getEntityCuriosRegistrySlots().isEmpty()) return false
        const equipped = entity.getEquippedCurios()
        for (let slot = 0; slot < equipped.getSlots(); slot++) {
            if (isGoldenMaggot(equipped.getStackInSlot(slot))) return true
        }
        return false
    }

    NativeEvents.onEvent($Priority.LOWEST, $Applicable, event => {
        const entity = event.getEntity()
        if (!isSupportedWearer(entity)) return

        const effect = event.getEffectInstance()
        if (!blockedEffects.some(blocked => effect.is(blocked))) return
        if (wearsGoldenMaggot(entity)) {
            event.setResult($Result.DO_NOT_APPLY)
        }
    })

    NativeEvents.onEvent($CurioChange, event => {
        const entity = event.getEntity()
        if (!isSupportedWearer(entity) || !isGoldenMaggot(event.getTo())) return

        for (const effect of blockedEffects) {
            entity.removeEffect(effect)
        }
    })
})
