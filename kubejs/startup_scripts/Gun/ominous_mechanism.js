;(function registerOminousMechanism() {
    const id = 'csd:ominous_mechanism'
    const cost = 8
    const $ModifierItem = Java.loadClass('io.redspace.irons_artifice.modifier.ModifierItem')
    const $ValueStackModifier = Java.loadClass('io.redspace.irons_artifice.modifier.ValueStackModifier')
    const $Properties = Java.loadClass('net.minecraft.world.item.Item$Properties')
    const $HashMap = Java.loadClass('java.util.HashMap')
    const $Tooltip = Java.loadClass('net.neoforged.neoforge.event.entity.player.ItemTooltipEvent')
    const $Translatable = Java.loadClass('net.minecraft.network.chat.contents.TranslatableContents')

    // 保留材料原来的注册 ID 和 64 个一组的堆叠上限。
    StartupEvents.registry('item', event => {
        event.createCustom(id, () => new $ModifierItem(
            new $Properties(), new $ValueStackModifier(new $HashMap())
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
        lines.add(pos++, Text.translate('item.csd.ominous_mechanism.ammo'))
        lines.add(pos, Text.translate('item.csd.ominous_mechanism.fallback'))
    })

    // 主背包和快捷栏可跨堆凑齐。这里只计算扣除方案，空响或取消开火都不扣物品。
    function planPayment(inventory) {
        let remaining = cost
        const payment = []
        for (let slot = 0; slot < 36; slot++) {
            let stack = inventory.getItem(slot)
            if (String(stack.id) !== 'poopsky:poop') continue
            let count = Math.min(remaining, stack.getCount())
            payment.push({ slot, count })
            remaining -= count
            if (remaining === 0) return payment
        }
        return null
    }

    StartupEvents.postInit(() => {
        const $Amount = Java.loadClass('io.redspace.irons_artifice.api.AmmoEvent$Amount')
        const $GunContainer = Java.loadClass('io.redspace.irons_artifice.menu.GunContainer')
        const $Components = Java.loadClass('io.redspace.irons_artifice.data.ShotComponents')
        const $Player = Java.loadClass('net.minecraft.world.entity.player.Player')
        const $ServerPlayer = Java.loadClass('net.minecraft.server.level.ServerPlayer')
        const $Priority = Java.loadClass('net.neoforged.bus.api.EventPriority')
        const mechanism = Item.getItem(id)

        // 客户端与服务端都会在检查弹匣前触发 Amount，空弹匣时也要允许客户端发起射击。
        NativeEvents.onEvent($Priority.LOWEST, $Amount, event => {
            const player = event.getEntity()
            if (!(player instanceof $Player) || event.getAmmoToConsume() !== 1) return
            const shot = event.getShotProfile()
            if (new $GunContainer(shot.itemStack()).countItem(mechanism) === 0) return
            if (!planPayment(player.getInventory())) return

            // ON_SHOT 在服务端确认开火后、生成所有弹丸前执行一次。
            if (player instanceof $ServerPlayer) {
                shot.modify($Components.ON_SHOT, effects => {
                    effects.add((level, shooter, profile) => {
                        const inventory = shooter.getInventory()
                        // 其他配件也能在开火前改变背包，重新核对槽位，避免误扣其他物品。
                        const payment = planPayment(inventory)
                        if (!payment) return
                        for (const part of payment) inventory.removeItem(part.slot, part.count)
                        inventory.setChanged()
                    })
                })
            }
            event.setAmmoToConsume(0)
        })
    })
})()
