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
    const $Screen = Platform.isClientEnvironment() ? Java.loadClass('net.minecraft.client.gui.screens.Screen') : null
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
        if (!$Screen || !$Screen.hasControlDown()) {
            lines.add(insertAt++, Text.translate(key + 'summary'))
            lines.add(insertAt, Text.translate(key + 'ctrl'))
            return
        }
        for (const line of ['launch', 'cost', 'heads', 'tails', 'edge', 'pity', 'prize', 'kill', 'bounty', 'blood']) {
            lines.add(insertAt++, Text.translate(key + line))
        }
    })

    const $RightClickItem = Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$RightClickItem')
    const $Result = Java.loadClass('net.minecraft.world.InteractionResult')
    const $Check = Java.loadClass('me.khajiitos.jackseconomy.item.CheckItem')
    const $Pre = Java.loadClass('io.redspace.irons_artifice.api.GunShootEvent$Pre')
    const $Impact = Java.loadClass('io.redspace.irons_artifice.api.BulletImpactEvent')
    const $Death = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingDeathEvent')
    const $Priority = Java.loadClass('net.neoforged.bus.api.EventPriority')
    const $HitState = Java.loadClass('io.redspace.irons_artifice.entity.Bullet$HitState')
    const $SoulCoin = Java.loadClass('io.redspace.irons_artifice.entity.SoulfireCoin')
    const $SoulModifier = Java.loadClass('io.redspace.irons_artifice.modifier.modifiers.SoulfireCoinModifier')
    const $Utils = Java.loadClass('io.redspace.irons_artifice.utils.Utils')
    const $EntityHit = Java.loadClass('net.minecraft.world.phys.EntityHitResult')
    const $Living = Java.loadClass('net.minecraft.world.entity.LivingEntity')
    const $Mob = Java.loadClass('net.minecraft.world.entity.Mob')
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
    const $ArtificeSounds = Java.loadClass('io.redspace.irons_artifice.registry.IronsArtificeSounds')
    const $Source = Java.loadClass('net.minecraft.sounds.SoundSource')
    const $Bullet = Java.loadClass('io.redspace.irons_artifice.entity.Bullet')
    const $Dust = Java.loadClass('net.minecraft.core.particles.DustParticleOptions')
    const $Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
    const purple = new $Dust($Vec3.fromRGB24(0xBC62FF).toVector3f(), 1.0)
    const stake = $Decimal.TEN
    const maxCurse = 5
    const coinTag = 'csd.cursed_coin'
    const redirected = 'csd.cursed_coin_redirected'
    const pendingTrail = 'csd.cursed_coin_pending_trail'
    // 每颗弹射弹丸独立保存一次抽奖机会。未击杀的弹丸消失后可随之回收。
    const $WeakHashMap = Java.loadClass('java.util.WeakHashMap')
    const killDraws = new $WeakHashMap()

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

    // 退款和奖金按 $10 为单位发放。钱包放不下或已取下时，改发等值黑曜石币。
    function payout(player, wallet, units) {
        if (!units) return
        if (wallet.getItem() instanceof $Wallet) {
            const total = $Wallet.getBalance(wallet).add(stake.multiply($Decimal.valueOf(units)))
            if (total.compareTo($Decimal.valueOf(wallet.getItem().getCapacity())) <= 0) {
                $Wallet.setBalance(wallet, total)
                return
            }
        }
        player.give(Item.of('jackseconomy:ten_dollar_bill', units))
    }

    function feedback(player, face, multiplier, layers, refundAmount, blood, pitch, won, bountyUnits) {
        const edge = face === 'edge'
        const tails = face === 'tails'
        const result = Text.translate(key + 'roll.' + face, String(multiplier), String(layers), String(refundAmount))
        if (won) result.append(Text.translate(key + 'roll.prize'))
        if (blood) {
            result.append(Text.translate(key + 'roll.blood'))
            player.playNotifySound($Sounds.WARDEN_HEARTBEAT, $Source.PLAYERS, 0.65, 1)
        }
        const message = bountyUnits ? result.copy().append(Text.translate(key + 'roll.bounty', String(bountyUnits * 10))) : result
        const sound = edge ? $Sounds.PLAYER_LEVELUP : tails ? $Sounds.CHAIN_HIT : $Sounds.EXPERIENCE_ORB_PICKUP
        player.playNotifySound(sound, $Source.PLAYERS, edge ? 0.8 : 0.45, pitch)
        player.serverLevel().sendParticles(purple, player.getX(), player.getY() + 1, player.getZ(),
            edge ? 24 : 4, 0.32, 0.25, 0.32, 0.04)
        return { result: result, message: message }
    }

    // 同一轮弹丸共享一次弹币机会。首次直接命中生物时判定，不在开火时下注。
    NativeEvents.onEvent($Pre, event => {
        const player = event.getEntity()
        if (!(player instanceof $ServerPlayer) || player instanceof $FakePlayer || !player.isAlive()) return
        const shot = event.getShotProfile()
        if (!hasCoin(shot.itemStack())) return
        let claimed = false
        shot.modify($Components.ON_HIT, effects => {
            effects.add((level, bullet, hit, hits) => {
                if (claimed || !(hit instanceof $EntityHit) || bullet.getTags().contains(redirected) ||
                    bullet.getTags().contains('csd.blaze_coin_redirected') ||
                    bullet.getTags().contains('csd.thunderfire_coin_redirected')) return
                const target = hit.getEntity()
                if (!(target instanceof $Living)) return
                claimed = true
                if (level.getRandom().nextDouble() >= $SoulModifier.SOUL_CHANCE) return

                const coin = $SoulCoin.launchSoul(level, target, bullet.getDeltaMovement())
                coin.addTag(coinTag)
                // 同步翻译键供客户端选择模型，空中不显示名称。
                coin.setCustomName(Text.translate(key + 'air'))
                coin.setCustomNameVisible(false)
                // 弹出时尚未掷出结果，用原调轻响一次。
                level.playSound(null, coin.getX(), coin.getY(), coin.getZ(), $ArtificeSounds.SOULFIRE_COIN_HIT.get(), $Source.NEUTRAL, 1, 1)
                level.sendParticles(purple, coin.getX(), coin.getY(), coin.getZ(), 8, 0.2, 0.2, 0.2, 0.02)
            })
        })
    })

    function drawPrize(player, wallet) {
        if (player.getRandom().nextInt(100) >= 40) return false
        payout(player, wallet, 2)
        return true
    }

    // 雷火串联只参加现金抽奖，余额不足时跳过，不进入掷币或击杀结算。
    global.csdFireCoins.drawCurse = player => {
        const wallet = $CuriosWallet.get(player)
        if (!(wallet.getItem() instanceof $Wallet)) return null
        const balance = $Wallet.getBalance(wallet)
        if (balance.compareTo(stake) < 0) return null
        $Wallet.setBalance(wallet, balance.subtract(stake))
        const won = drawPrize(player, wallet)
        return Text.translate(key + (won ? 'draw.win' : 'draw.miss'))
    }

    function settle(player, bullet, hasTarget) {
        const shot = bullet.getProfile()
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
        const pity = layers >= maxCurse
        const face = roll === 99 ? 'edge' : roll < 50 || pity ? 'heads' : 'tails'
        const multiplier = face === 'edge' ? 5 : face === 'heads' ? 2 + layers : 0.75
        // 按结算前的层数定调，首次反面为 0.85，之后每层降低 0.07。
        let pitch = pity ? 1.32 : 1.15
        if (face === 'tails') pitch = 0.85 - layers * 0.07
        if (face === 'edge') pitch = 1.5

        // 同一枪的弹丸浅拷贝组件表。单独复制这颗弹丸的伤害值，保留其他配件的修正。
        const damage = shot.peek($Components.DAMAGE).copy()
        damage.addModifier(new $Value(multiplier - 1, $Operation.MULTIPLY_TOTAL))
        shot.components().set($Components.DAMAGE, damage)
        if (cash) {
            $Wallet.setBalance(wallet, balance.subtract(stake))
            paid++
        }

        // 本次反面立即加奖，正面和立币按清零前的层数计奖。
        const bountyUnits = cash && hasTarget ? 1 + layers + (face === 'tails' ? 1 : 0) : 0
        layers = face === 'tails' ? layers + 1 : 0
        state.putInt('csd_coin_curse', layers)
        state.putInt('csd_coin_paid', layers ? paid : 0)
        data.put('PlayerPersisted', state)
        if (face === 'edge') payout(player, wallet, paid)
        const won = cash && face === 'heads' && drawPrize(player, wallet)
        if (blood) {
            player.setHealth(Math.max(0, player.getHealth() - 1))
            // 直接扣生命不会走受伤流程，归零时显式触发死亡结算。
            if (player.getHealth() <= 0) player.die(player.damageSources().magic())
        }
        const notice = feedback(player, face, multiplier, layers, paid * 10, blood, pitch, won, bountyUnits)
        if (bountyUnits) {
            killDraws.put(bullet, { shooter: String(player.getStringUuid()), units: bountyUnits, result: notice.result })
        }
        return { pitch: pitch, message: notice.message }
    }

    // 只认这颗弹丸直接造成的首个敌怪死亡。穿透、连锁伤害和后续击杀不重复抽奖。
    NativeEvents.onEvent($Priority.LOWEST, $Death, event => {
        if (event.isCanceled() || killDraws.isEmpty()) return
        const source = event.getSource()
        // KubeJS 将 DamageSource 的直接伤害实体映射为 getImmediate()。
        const player = source.getPlayer()
        if (!(player instanceof $ServerPlayer) || !player.isAlive() || player.isSpectator()) return
        const bullet = source.getImmediate()
        if (!(bullet instanceof $Bullet) || !bullet.getTags().contains(redirected)) return
        const victim = event.getEntity()
        if (!(victim instanceof $Mob) || !victim.isMonster()) return
        const draw = killDraws.remove(bullet)
        if (!draw || draw.shooter !== String(player.getStringUuid())) return

        const won = player.getRandom().nextInt(100) < 50
        if (won) {
            payout(player, $CuriosWallet.get(player), draw.units)
            player.playNotifySound($Sounds.EXPERIENCE_ORB_PICKUP, $Source.PLAYERS, 0.7, 1.5)
        }
        // 两次结算可能只隔一刻，保留第一次的结果和派彩。
        const message = draw.result.copy()
        message.append(Text.translate(key + (won ? 'roll.kill' : 'roll.miss'), String(draw.units * 10)))
        player.displayClientMessage(message, true)
    })

    // 在原生魂火强化之前接管带诅咒标记的硬币。普通魂火硬币仍由原模组处理。
    NativeEvents.onEvent($Priority.HIGH, $Impact, event => {
        if (event.isCanceled()) return
        const hit = event.getRayTraceResult()
        if (!(hit instanceof $EntityHit)) return
        const coin = hit.getEntity()
        if (!(coin instanceof $SoulCoin) || coin.getLevel().isClientSide()) return
        if (!coin.getTags().contains(coinTag)) return
        if (event.getBullet().getTags().contains('csd.thunderfire_coin_redirected')) return

        event.setCanceled(true)
        const bullet = event.getBullet()
        // 与魂火硬币一样，任何玩家都能射中。仅由击中者承担赌注、诅咒和退款。
        const player = bullet.getOwner()
        if (coin.isRemoved() || coin.isInvulnerable() || coin.onGround() ||
            !(player instanceof $ServerPlayer) || player instanceof $FakePlayer || !player.isAlive() ||
            player.isSpectator() || bullet.getTags().contains(redirected) || bullet.getTags().contains('csd.blaze_coin_redirected')) {
            bullet.markPierced(coin)
            return
        }

        const target = coin.findRedirectTarget(player)
        const point = hit.getLocation()
        const random = bullet.getRandom()
        coin.discard()
        bullet.addTag(redirected)
        if (target) {
            let direction = target.getBoundingBox().getCenter().subtract(point)
            let aim = $Utils.directionWithinCone(direction, $SoulCoin.REDIRECT_SPREAD_DEGREES, random)
            let speed = Math.min(bullet.getDeltaMovement().length(), $SoulCoin.REDIRECT_MAX_SPEED)
            bullet.setDeltaMovement(aim.scale(speed))
            bullet.hasImpulse = true
            bullet.clearPierced()
            bullet.addTag(pendingTrail)
            event.setHitState($HitState.STOP)
        } else {
            event.setHitState($HitState.CONTINUE)
        }
        // 沿用原模组的弹射声，硬币声根据本次实际结算结果变调。
        const roll = settle(player, bullet, !!target)
        player.displayClientMessage(roll.message, true)
        const level = coin.getLevel()
        level.playSound(null, point.x, point.y, point.z, $ArtificeSounds.BULLET_IMPACT_RICOCHET.get(),
            $Source.NEUTRAL, 2, 0.9 + random.nextFloat() * 0.2)
        level.playSound(null, point.x, point.y, point.z, $ArtificeSounds.SOULFIRE_COIN_HIT.get(),
            $Source.NEUTRAL, 2, roll.pitch + (random.nextFloat() - 0.5) * 0.04)
        player.serverLevel().sendParticles(purple, coin.getX(), coin.getY(), coin.getZ(), 15, 0.18, 0.18, 0.18, 0.06)
    })
})()
