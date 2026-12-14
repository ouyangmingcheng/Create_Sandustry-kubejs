;(function registerCursedCoin() {
    const id = 'csd:cursed_coin'
    const key = 'item.csd.cursed_coin.'
    const $ModifierItem = Java.loadClass('io.redspace.irons_artifice.modifier.ModifierItem')
    const $ValueStackModifier = Java.loadClass('io.redspace.irons_artifice.modifier.ValueStackModifier')
    const $Properties = Java.loadClass('net.minecraft.world.item.Item$Properties')
    const $HashMap = Java.loadClass('java.util.HashMap')

    // 配件槽要求 ModifierItem。静态修正留空，预览、换弹和属性重算都不应下注。
    StartupEvents.registry('item', event => {
        event.createCustom(id, () => new $ModifierItem(
            new $Properties().stacksTo(1), new $ValueStackModifier(new $HashMap())
        ))
    })

    const $Tooltip = Java.loadClass('net.neoforged.neoforge.event.entity.player.ItemTooltipEvent')
    const $Translatable = Java.loadClass('net.minecraft.network.chat.contents.TranslatableContents')
    NativeEvents.onEvent($Tooltip, event => {
        if (event.getItemStack().id !== id) return
        const lines = event.getToolTip()
        // 高级提示的 ID 和组件信息已经在列表末尾。按原生标题定位，缺失时放在物品名下方。
        let insertAt = Math.min(1, lines.size())
        for (let i = 0; i < lines.size(); i++) {
            let content = lines.get(i).getContents()
            if (content instanceof $Translatable && String(content.getKey()) === 'irons_artifice.tooltip.when_used_as_modifier') {
                insertAt = i + 1
                break
            }
        }
        for (const line of ['cost', 'heads', 'tails', 'edge', 'pity', 'blood']) {
            lines.add(insertAt++, Text.translate(key + line))
        }
    })

    const $RightClickItem = Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$RightClickItem')
    const $Result = Java.loadClass('net.minecraft.world.InteractionResult')
    const $Check = Java.loadClass('me.khajiitos.jackseconomy.item.CheckItem')
    const $Pre = Java.loadClass('io.redspace.irons_artifice.api.GunShootEvent$Pre')
    const $GunContainer = Java.loadClass('io.redspace.irons_artifice.menu.GunContainer')
    const $Components = Java.loadClass('io.redspace.irons_artifice.data.ShotComponents')
    const $Value = Java.loadClass('io.redspace.irons_artifice.data.ValueModifier')
    const $Operation = Java.loadClass('io.redspace.irons_artifice.data.ValueModifier$Operation')
    const $ServerPlayer = Java.loadClass('net.minecraft.server.level.ServerPlayer')
    const $FakePlayer = Java.loadClass('net.neoforged.neoforge.common.util.FakePlayer')
    const $CuriosWallet = Java.loadClass('me.khajiitos.jackseconomy.curios.CuriosWallet')
    const $Wallet = Java.loadClass('me.khajiitos.jackseconomy.item.WalletItem')
    const $GoldenWallet = Java.loadClass('me.khajiitos.jackseconomy.item.GoldenWalletItem')
    const $Decimal = Java.loadClass('java.math.BigDecimal')
    const $Sounds = Java.loadClass('net.minecraft.sounds.SoundEvents')
    const $Source = Java.loadClass('net.minecraft.sounds.SoundSource')
    const $Particles = Java.loadClass('net.minecraft.core.particles.ParticleTypes')
    const stake = $Decimal.TEN
    const maxCurse = 5

    // 手持右键单独抛一次硬币，不读取或改变配件的连败层数和赌注。
    NativeEvents.onEvent($RightClickItem, event => {
        const coin = event.getItemStack()
        if (coin.isEmpty() || coin.id !== id || event.isCanceled()) return
        const player = event.getEntity()
        if (player instanceof $FakePlayer || !player.isAlive() || player.isSpectator()) return

        // 两端都结束本次交互，防止继续尝试另一只手。随机数和物品变更只在服务端执行。
        event.setCancellationResult($Result.SUCCESS)
        event.setCanceled(true)
        if (!(player instanceof $ServerPlayer)) return

        const wallet = $CuriosWallet.get(player)
        if (!(wallet.getItem() instanceof $Wallet) || wallet.getItem() instanceof $GoldenWallet) {
            player.displayClientMessage(Text.translate(key + 'use.no_wallet'), true)
            return
        }
        const before = $Wallet.getBalance(wallet)
        if (before.signum() <= 0) {
            player.displayClientMessage(Text.translate(key + 'use.empty'), true)
            return
        }

        const won = player.getRandom().nextBoolean()
        const total = won ? before.add(before) : before.divide($Decimal.TWO)
        const capacity = $Decimal.valueOf(wallet.getItem().getCapacity())
        const deposit = total.min(capacity)
        const excess = total.subtract(deposit)
        let check = null
        if (excess.signum() > 0) {
            check = Item.of('jackseconomy:check')
            $Check.setBalance(check, excess)
        }

        $Wallet.setBalance(wallet, deposit)
        coin.shrink(1)
        if (check) {
            // 直接交到原手中，即使背包已满也不会把支票掉到地上。
            if (coin.isEmpty()) player.setItemInHand(event.getHand(), check)
            else player.give(check)
        }

        const message = Text.translate(key + (won ? 'use.win' : 'use.loss'),
            before.stripTrailingZeros().toPlainString(), total.stripTrailingZeros().toPlainString())
        if (check) message.append(Text.translate(key + 'use.check', excess.stripTrailingZeros().toPlainString()))
        player.displayClientMessage(message, true)
        player.playNotifySound(won ? $Sounds.PLAYER_LEVELUP : $Sounds.WARDEN_HEARTBEAT, $Source.PLAYERS, 0.8, 1)
    })

    function hasCoin(stack) {
        const slots = new $GunContainer(stack)
        for (let i = 0; i < slots.getContainerSize(); i++) {
            if (slots.getItem(i).id === id) return true
        }
        return false
    }

    // 只退本轮真实扣过的钱。更换钱包、钱包已满或取下时，用等值黑曜石币补发。
    function refund(player, wallet, paid) {
        if (!paid) return
        if (wallet.getItem() instanceof $Wallet) {
            const total = $Wallet.getBalance(wallet).add(stake.multiply($Decimal.valueOf(paid)))
            if (total.doubleValue() <= wallet.getItem().getCapacity()) {
                $Wallet.setBalance(wallet, total)
                return
            }
        }
        player.give(Item.of('jackseconomy:ten_dollar_bill', paid))
    }

    function feedback(player, face, multiplier, layers, refundAmount, blood) {
        const edge = face === 'edge'
        const tails = face === 'tails'
        const result = Text.translate(key + 'roll.' + face, String(multiplier), String(layers), String(refundAmount))
        if (blood) {
            result.append(Text.translate(key + 'roll.blood'))
            player.playNotifySound($Sounds.WARDEN_HEARTBEAT, $Source.PLAYERS, 0.65, 1)
        }
        player.displayClientMessage(result, true)
        const sound = edge ? $Sounds.PLAYER_LEVELUP : tails ? $Sounds.CHAIN_HIT : $Sounds.EXPERIENCE_ORB_PICKUP
        player.playNotifySound(sound, $Source.PLAYERS, edge ? 0.8 : 0.45, tails ? 0.6 + layers * 0.2 : 1.25)
        const particle = edge ? $Particles.TOTEM_OF_UNDYING : tails ? $Particles.WITCH : $Particles.END_ROD
        player.serverLevel().sendParticles(particle, player.getX(), player.getY() + 1, player.getZ(),
            edge ? 24 : 4, 0.32, 0.25, 0.32, 0.04)
    }

    // 服务端每次开火只触发一次 Pre，所有弹丸共用同一结果，多枚硬币也只算一次。
    NativeEvents.onEvent($Pre, event => {
        const player = event.getEntity()
        if (!(player instanceof $ServerPlayer) || player instanceof $FakePlayer || !player.isAlive()) return
        const shot = event.getShotProfile()
        if (!hasCoin(shot.itemStack())) return

        const wallet = $CuriosWallet.get(player)
        const balance = wallet.getItem() instanceof $Wallet ? $Wallet.getBalance(wallet) : $Decimal.ZERO
        const cash = balance.compareTo(stake) >= 0
        // 金钱包是模组的无限资金道具，余额为 -1，不写入也不累计可退金额。
        const blood = !cash && !(wallet.getItem() instanceof $GoldenWallet)

        const data = player.getPersistentData()
        const state = data.getCompound('PlayerPersisted')
        let layers = state.getInt('csd_coin_curse')
        let paid = state.getInt('csd_coin_paid')
        const roll = player.getRandom().nextInt(100)
        const face = roll === 99 ? 'edge' : roll < 50 || layers >= maxCurse ? 'heads' : 'tails'
        const multiplier = face === 'edge' ? 5 : face === 'heads' ? 2 + layers : 0.75

        shot.modifyValue($Components.DAMAGE, new $Value(multiplier - 1, $Operation.MULTIPLY_TOTAL))
        if (cash) {
            $Wallet.setBalance(wallet, balance.subtract(stake))
            paid++
        }

        layers = face === 'tails' ? layers + 1 : 0
        state.putInt('csd_coin_curse', layers)
        state.putInt('csd_coin_paid', layers ? paid : 0)
        data.put('PlayerPersisted', state)
        if (face === 'edge') refund(player, wallet, paid)
        if (blood) {
            player.setHealth(Math.max(0, player.getHealth() - 1))
            // 直接扣生命不会走受伤流程，归零时显式触发死亡结算。
            if (player.getHealth() <= 0) player.die(player.damageSources().magic())
        }
        feedback(player, face, multiplier, layers, paid * 10, blood)
    })
})()
