;(function registerCreativeBlazeCakeModifier() {
    const id = 'csd:creative_blaze_cake_modifier'
    const key = 'item.csd.creative_blaze_cake_modifier.'
    const mark = 'csd.eternal_blaze'
    const $ModifierItem = Java.loadClass('io.redspace.irons_artifice.modifier.ModifierItem')
    const $ValueStackModifier = Java.loadClass('io.redspace.irons_artifice.modifier.ValueStackModifier')
    const $Properties = Java.loadClass('net.minecraft.world.item.Item$Properties')
    const $HashMap = Java.loadClass('java.util.HashMap')
    const $GunContainer = Java.loadClass('io.redspace.irons_artifice.menu.GunContainer')
    const $Components = Java.loadClass('io.redspace.irons_artifice.data.ShotComponents')
    const $Pre = Java.loadClass('io.redspace.irons_artifice.api.GunShootEvent$Pre')
    const $EntityHit = Java.loadClass('net.minecraft.world.phys.EntityHitResult')
    const $Living = Java.loadClass('net.minecraft.world.entity.LivingEntity')
    const $Tick = Java.loadClass('net.neoforged.neoforge.event.tick.EntityTickEvent$Post')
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
        lines.add(pos++, Text.translate(key + 'ignite'))
        lines.add(pos, Text.translate(key + 'extinguish'))
    })

    function equipped(stack) {
        const slots = new $GunContainer(stack)
        for (let i = 0; i < slots.getContainerSize(); i++) {
            if (slots.getItem(i).id === id) return true
        }
        return false
    }

    function showFire(target, burning) {
        // 只维持一刻的火焰，避免与下方每秒一次的灼烧重复结算。
        target.setRemainingFireTicks(burning ? 1 : 0)
        target.setSharedFlagOnFire(burning)
    }

    NativeEvents.onEvent($Pre, event => {
        const shot = event.getShotProfile()
        if (!equipped(shot.itemStack())) return
        const shooter = event.getEntity()
        // 同一枪的所有弹丸共享回调。用发射时的配件状态，仅处理直接命中的目标。
        const seen = new Set()
        shot.modify($Components.POST_HIT_EFFECTS, effects => {
            effects.add((level, bullet, hit, target) => {
                if (!(hit instanceof $EntityHit) || !(target instanceof $Living)) return
                const targetId = target.getId()
                if (hit.getEntity().getId() !== targetId || seen.has(targetId)) return
                if (!target.isAlive() || target.isSpectator() || target.isInvulnerable() || target.fireImmune()) return
                if (targetId === shooter.getId() || target.isOnSameTeam(shooter)) return
                seen.add(targetId)
                // 单独标记永燃，普通火焰不算作第一次命中。
                if (target.removeTag(mark)) showFire(target, false)
                else if (target.addTag(mark)) showFire(target, true)
            })
        })
    })

    // 实体标签随区块存档。水、雨和细雪会在实体更新中清火，更新后恢复显示。
    NativeEvents.onEvent($Tick, event => {
        const target = event.getEntity()
        if (!(target instanceof $Living) || !target.getTags().contains(mark) || target.getLevel().isClientSide()) return
        if (!target.isAlive() || target.isSpectator() || target.fireImmune()) {
            target.removeTag(mark)
            showFire(target, false)
            return
        }
        showFire(target, true)
        if (target.tickCount % 20 === 0 && !target.isInLava()) {
            target.attack(target.damageSources().onFire(), 1)
        }
    })
})()
