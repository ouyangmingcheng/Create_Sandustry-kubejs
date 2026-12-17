;(function registerGoldfireCoin() {
    const fire = global.csdFireCoins
    const coinTag = 'csd.goldfire_coin'
    const $Coin = Java.loadClass('io.redspace.irons_artifice.entity.SoulfireCoin')
    const $Bullet = Java.loadClass('io.redspace.irons_artifice.entity.Bullet')
    const $GunItem = Java.loadClass('io.redspace.irons_artifice.item.GunItem')
    const $ReloadState = Java.loadClass('io.redspace.irons_artifice.item.ReloadState')
    const $Gunplay = Java.loadClass('io.redspace.irons_artifice.item.GunplayManager')
    const $TickPre = Java.loadClass('net.neoforged.neoforge.event.tick.EntityTickEvent$Pre')
    const $Clip = Java.loadClass('net.minecraft.world.level.ClipContext')
    const $Block = Java.loadClass('net.minecraft.world.level.ClipContext$Block')
    const $Fluid = Java.loadClass('net.minecraft.world.level.ClipContext$Fluid')
    const $HitType = Java.loadClass('net.minecraft.world.phys.HitResult$Type')
    const $WeakHashMap = Java.loadClass('java.util.WeakHashMap')
    const flights = new $WeakHashMap()
    const $Impact = Java.loadClass('io.redspace.irons_artifice.api.BulletImpactEvent')
    const $Priority = Java.loadClass('net.neoforged.bus.api.EventPriority')
    const $EntityHit = Java.loadClass('net.minecraft.world.phys.EntityHitResult')
    const $Effects = Java.loadClass('net.minecraft.world.effect.MobEffects')
    const $Effect = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
    const $Sounds = Java.loadClass('io.redspace.irons_artifice.registry.IronsArtificeSounds')
    const $Source = Java.loadClass('net.minecraft.sounds.SoundSource')

    fire.register('csd:goldfire_coin_modifier', ['launch', 'hit', 'apple', 'refill'], () => 0.1, launch, false)

    // 直接补满接收者手中的枪，结束未完成的换弹，不走消耗背包弹药的普通装填流程。
    function refill(player, stack) {
        const gun = stack.getItem()
        if (!(gun instanceof $GunItem)) return false
        const capacity = gun.magazineCapacity()
        const magazine = $GunItem.getMagazine(stack)
        const reloading = $GunItem.isReloading(stack)
        const full = magazine.isFull(capacity)
        if (full && !reloading) return false
        if (!full) $GunItem.setMagazine(stack, magazine.with(capacity))
        if (reloading) {
            $ReloadState.remove(stack)
            $Gunplay.cancelGunAnimation(player, stack)
        }
        return true
    }

    function nearestPlayer(level, point) {
        let nearest = null
        let best = Infinity
        for (let player of level.getPlayers(p => fire.validPlayer(p) && !p.isRemoved())) {
            let distance = point.distanceToSqr(player.getBoundingBox().getCenter())
            if (distance < best) {
                nearest = player
                best = distance
            }
        }
        return nearest
    }

    // 原版弹丸会跳过射手和队友。仅接管金火回程，逐段检测墙壁与接收者的碰撞箱。
    NativeEvents.onEvent($Priority.HIGHEST, $TickPre, event => {
        const bullet = event.getEntity()
        if (!(bullet instanceof $Bullet) || event.isCanceled() || !bullet.getTags().contains(fire.gold)) return
        const level = bullet.getLevel()
        if (level.isClientSide()) return
        event.setCanceled(true)
        const flight = flights.get(bullet)
        if (!flight || !fire.validPlayer(flight.target) || flight.target.isRemoved() ||
            flight.target.serverLevel() !== level || --flight.ticks < 0) {
            flights.remove(bullet)
            bullet.discard()
            return
        }

        const player = flight.target
        const box = player.getBoundingBox()
        const start = bullet.position()
        const center = box.getCenter()
        const distance = start.distanceTo(center)
        const end = distance <= flight.speed ? center : start.lerp(center, flight.speed / distance)
        const block = level.clip(new $Clip(start, end, $Block.COLLIDER, $Fluid.NONE, bullet))
        const stop = block.getLocation()
        // 本段最远只飞到玩家中心，因此不可能在一刻内穿出接收者的碰撞箱。
        const contact = box.contains(start) || box.contains(stop)
        const point = stop
        const steps = Math.max(1, Math.ceil(start.distanceTo(point) * 5))
        for (let i = 1; i <= steps; i++) {
            let pos = start.lerp(point, i / steps)
            level.sendParticles(fire.goldParticle, pos.x, pos.y, pos.z, 1, 0, 0, 0, 0)
        }
        if (!contact && block.getType() === $HitType.MISS) {
            bullet.setDeltaMovement(end.subtract(start))
            bullet.setPos(end)
            return
        }
        flights.remove(bullet)
        bullet.discard()
        if (!contact) return
        player.addEffect(new $Effect($Effects.REGENERATION, 100, 1), player)
        player.addEffect(new $Effect($Effects.ABSORPTION, 2400, 0), player)
        const main = refill(player, player.getMainHandItem())
        const off = refill(player, player.getOffhandItem())
        if (main || off) {
            player.getInventory().setChanged()
            player.containerMenu.broadcastChanges()
        }
        level.sendParticles(fire.goldParticle, center.x, center.y, center.z, 20, 0.3, 0.45, 0.3, 0.03)
        fire.coinRolls(bullet.getProfile())(level, player, bullet.getDeltaMovement())
    })

    function launch(level, target, velocity) {
        const coin = $Coin.launchSoul(level, target, velocity)
        coin.addTag(coinTag)
        coin.setCustomName(Text.translate('item.csd.goldfire_coin_modifier.air'))
        coin.setCustomNameVisible(false)
        const pos = target.getEyePosition()
        level.playSound(null, pos.x, pos.y, pos.z, $Sounds.SOULFIRE_COIN_HIT.get(), $Source.NEUTRAL, 1, 1.65)
        level.sendParticles(fire.goldParticle, pos.x, pos.y, pos.z, 12, 0.2, 0.2, 0.2, 0.06)
    }

    NativeEvents.onEvent($Priority.HIGHEST, $Impact, event => {
        if (event.isCanceled()) return
        const hit = event.getRayTraceResult()
        if (!(hit instanceof $EntityHit)) return
        const coin = hit.getEntity()
        if (!(coin instanceof $Coin) || coin.getLevel().isClientSide()) return
        const bullet = event.getBullet()
        const tags = bullet.getTags()
        if (tags.contains(fire.thunder)) return
        if (!coin.getTags().contains(coinTag) && !tags.contains(fire.gold)) return
        event.setCanceled(true)
        const player = bullet.getOwner()
        if (!fire.available(coin) || !fire.validPlayer(player) || fire.redirected(bullet)) {
            bullet.markPierced(coin)
            return
        }

        const point = hit.getLocation()
        const target = nearestPlayer(coin.getLevel(), point) || player
        const speed = Math.min(bullet.getDeltaMovement().length(), $Coin.REDIRECT_MAX_SPEED)
        flights.put(bullet, { target: target, speed: speed, ticks: 40 })
        bullet.addTag(fire.gold)
        fire.bounce(event, coin, target, 1)
    })
})()
