;(function registerPoopBullet() {
    const id = 'csd:poop_bullet'
    const $ModifierItem = Java.loadClass('io.redspace.irons_artifice.modifier.ModifierItem')
    const $ValueStackModifier = Java.loadClass('io.redspace.irons_artifice.modifier.ValueStackModifier')
    const $Properties = Java.loadClass('net.minecraft.world.item.Item$Properties')
    const $HashMap = Java.loadClass('java.util.HashMap')
    const $Tooltip = Java.loadClass('net.neoforged.neoforge.event.entity.player.ItemTooltipEvent')
    const $Translatable = Java.loadClass('net.minecraft.network.chat.contents.TranslatableContents')

    StartupEvents.registry('item', event => {
        event.createCustom(id, () => new $ModifierItem(
            new $Properties().stacksTo(1), new $ValueStackModifier(new $HashMap())
        ))
    })

    NativeEvents.onEvent($Tooltip, event => {
        if (event.getItemStack().id !== id) return
        const lines = event.getToolTip()
        let pos = Math.min(1, lines.size())
        for (let i = 0; i < lines.size(); i++) {
            let content = lines.get(i).getContents()
            if (content instanceof $Translatable && String(content.getKey()) === 'irons_artifice.tooltip.when_used_as_modifier') {
                pos = i + 1
                break
            }
        }
        lines.add(pos++, Text.translate('item.csd.poop_bullet.weakness'))
        lines.add(pos++, Text.translate('item.csd.poop_bullet.incontinence'))
        lines.add(pos, Text.translate('item.csd.poop_bullet.stacking'))
    })

    StartupEvents.postInit(() => {
        const $Pre = Java.loadClass('io.redspace.irons_artifice.api.GunShootEvent$Pre')
        const $GunContainer = Java.loadClass('io.redspace.irons_artifice.menu.GunContainer')
        const $Components = Java.loadClass('io.redspace.irons_artifice.data.ShotComponents')
        const $EntityHit = Java.loadClass('net.minecraft.world.phys.EntityHitResult')
        const $Living = Java.loadClass('net.minecraft.world.entity.LivingEntity')
        const $Instance = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
        const $MobEffects = Java.loadClass('net.minecraft.world.effect.MobEffects')
        const $BuiltIn = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
        const $Registries = Java.loadClass('net.minecraft.core.registries.Registries')
        const $Key = Java.loadClass('net.minecraft.resources.ResourceKey')
        const $Location = Java.loadClass('net.minecraft.resources.ResourceLocation')
        const incontinence = $BuiltIn.MOB_EFFECT.getHolderOrThrow(
            $Key.create($Registries.MOB_EFFECT, $Location.parse('poopsky:fecal_incontinence'))
        )
        const modifier = Item.getItem(id)

        NativeEvents.onEvent($Pre, event => {
            const shot = event.getShotProfile()
            const slots = new $GunContainer(shot.itemStack())
            const count = slots.countItem(modifier)
            if (count === 0) return
            const shooter = event.getEntity()
            // 只在直接命中时生效，同一枪的多个弹丸对每个目标只施加一次。
            const seen = new Set()
            shot.modify($Components.POST_HIT_EFFECTS, effects => {
                effects.add((level, bullet, hit, target) => {
                    if (!(hit instanceof $EntityHit) || !(target instanceof $Living)) return
                    const targetId = target.getId()
                    if (targetId !== hit.getEntity().getId() || seen.has(targetId)) return
                    if (!target.isAlive() || target.isSpectator() || target.isInvulnerable()) return
                    if (targetId === shooter.getId() || target.isOnSameTeam(shooter)) return
                    seen.add(targetId)
                    // 只按装配数量叠加时长。重复命中仍按原版规则刷新。
                    target.addEffect(new $Instance($MobEffects.WEAKNESS, 6 * 20 * count, 1), shooter)
                    target.addEffect(new $Instance(incontinence, 7 * 20 * count, 3), shooter)
                })
            })
        })
    })
})()
