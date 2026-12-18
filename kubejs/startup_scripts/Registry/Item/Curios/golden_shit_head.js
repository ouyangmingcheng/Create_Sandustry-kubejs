StartupEvents.postInit(() => {
    const $StatAward = Java.loadClass('net.neoforged.neoforge.event.StatAwardEvent')
    const $EntityTickPre = Java.loadClass('net.neoforged.neoforge.event.tick.EntityTickEvent$Pre')
    const $EntityTickPost = Java.loadClass('net.neoforged.neoforge.event.tick.EntityTickEvent$Post')
    const $Priority = Java.loadClass('net.neoforged.bus.api.EventPriority')
    const $ServerLevel = Java.loadClass('net.minecraft.server.level.ServerLevel')
    const $LivingEntity = Java.loadClass('net.minecraft.world.entity.LivingEntity')
    const $FlushToilet = Java.loadClass('com.altnoir.poopsky.content.entity.p.FlushToiletEntity')
    const $FlushToiletBlockEntity = Java.loadClass('com.altnoir.poopsky.content.block.entity.FlushToiletBlockEntity')
    const $MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')
    const $EffectInstance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
    const $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
    const $Registries = Java.loadClass('net.minecraft.core.registries.Registries')
    const $ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation')
    const $ResourceKey = Java.loadClass('net.minecraft.resources.ResourceKey')

    const radius = 8
    const duration = 10
    const activeSeats = new Map()
    function poopSkyEffect(id) {
        const key = $ResourceKey.create($Registries.MOB_EFFECT, $ResourceLocation.parse(id))
        return $BuiltInRegistries.MOB_EFFECT.getHolderOrThrow(key)
    }

    const effects = [
        $MobEffects.BLINDNESS, $MobEffects.CONFUSION, $MobEffects.HUNGER, $MobEffects.DARKNESS, $MobEffects.POISON,
        poopSkyEffect('poopsky:infestation'), poopSkyEffect('poopsky:fecal_incontinence')
    ]

    function wearsHat(entity) {
        if (entity.getEntityCuriosRegistrySlots().isEmpty()) return false
        const equipped = entity.getEquippedCurios()
        for (let slot = 0; slot < equipped.getSlots(); slot++) {
            if (equipped.getStackInSlot(slot).id === 'poopsky:golden_shit') return true
        }
        return false
    }

    function applyHatEffects(level, wearer) {
        const area = wearer.getBoundingBox().inflate(radius)
        const position = wearer.position()
        const nearby = level.getEntities(wearer, area)
        for (const target of nearby) {
            if (!(target instanceof $LivingEntity) || !target.isAlive() || target.isSpectator()) continue
            if (target.distanceToSqr(position) > radius * radius) continue
            for (const effect of effects) target.addEffect(new $EffectInstance(effect, duration), wearer)
        }
    }

    // 蹲厕和金粪便触发的排便由 PoopSky 增加玩家排便统计。
    NativeEvents.onEvent($Priority.LOWEST, $StatAward, event => {
        if (event.getValue() <= 0 || String(event.getStat().getValue()) !== 'poopsky:poop_stats') return
        const wearer = event.getEntity()
        const level = wearer.getLevel()
        if (!(level instanceof $ServerLevel) || wearer.getVehicle() instanceof $FlushToilet || !wearsHat(wearer)) return
        applyHatEffects(level, wearer)
    })

    // 坐马桶时比较本次实体 tick 前后的产物槽，满桶或等待冷却时不会触发。
    NativeEvents.onEvent($Priority.LOWEST, $EntityTickPre, event => {
        const seat = event.getEntity()
        if (!(seat instanceof $FlushToilet)) return
        const level = seat.getLevel()
        if (!(level instanceof $ServerLevel)) return
        const wearer = seat.getFirstPassenger()
        if (!(wearer instanceof $LivingEntity) || !wearsHat(wearer)) return
        const toilet = level.getBlockEntity(seat.blockPosition())
        if (!(toilet instanceof $FlushToiletBlockEntity)) return

        const output = toilet.getItemHandler().getStackInSlot(0)
        activeSeats.set(seat.getStringUuid(), { wearer, toilet, item: output.id, count: output.getCount() })
    })

    NativeEvents.onEvent($EntityTickPost, event => {
        const seat = event.getEntity()
        if (!(seat instanceof $FlushToilet)) return
        const level = seat.getLevel()
        if (!(level instanceof $ServerLevel)) return
        const id = seat.getStringUuid()
        const before = activeSeats.get(id)
        if (!before) return

        activeSeats.delete(id)
        const output = before.toilet.getItemHandler().getStackInSlot(0)
        if (!output.isEmpty() && (output.id !== before.item || output.getCount() > before.count)) {
            applyHatEffects(level, before.wearer)
        }
    })
})
