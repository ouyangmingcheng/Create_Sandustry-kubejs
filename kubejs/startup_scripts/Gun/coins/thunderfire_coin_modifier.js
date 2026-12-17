;(function registerThunderfireCoin() {
    const fire = global.csdFireCoins
    const key = 'item.csd.thunderfire_coin_modifier.'
    const coinTag = 'csd.thunderfire_coin'
    const chainRadius = 8
    const retargetRadius = 8
    const strikeInterval = 5
    const $WeakHashMap = Java.loadClass('java.util.WeakHashMap')
    const $Pre = Java.loadClass('io.redspace.irons_artifice.api.GunShootEvent$Pre')
    const $GunContainer = Java.loadClass('io.redspace.irons_artifice.menu.GunContainer')
    const $Impact = Java.loadClass('io.redspace.irons_artifice.api.BulletImpactEvent')
    const $Struck = Java.loadClass('net.neoforged.neoforge.event.entity.EntityStruckByLightningEvent')
    const $Living = Java.loadClass('net.minecraft.world.entity.LivingEntity')
    const $Mob = Java.loadClass('net.minecraft.world.entity.Mob')
    const $TickPre = Java.loadClass('net.neoforged.neoforge.event.tick.EntityTickEvent$Pre')
    const $Bullet = Java.loadClass('io.redspace.irons_artifice.entity.Bullet')
    const $Priority = Java.loadClass('net.neoforged.bus.api.EventPriority')
    const $Coin = Java.loadClass('io.redspace.irons_artifice.entity.SoulfireCoin')
    const $Components = Java.loadClass('io.redspace.irons_artifice.data.ShotComponents')
    const $Value = Java.loadClass('io.redspace.irons_artifice.data.ValueModifier')
    const $Operation = Java.loadClass('io.redspace.irons_artifice.data.ValueModifier$Operation')
    const $SoulFire = Java.loadClass('io.redspace.irons_artifice.modifier.on_hit_handlers.SoulFirePostHit')
    const $Lightning = Java.loadClass('io.redspace.irons_artifice.modifier.modifiers.ChainLightningModifier')
    const $Chain = Java.loadClass('io.redspace.irons_artifice.modifier.on_hit_handlers.ChainLightningOnHit')
    const $Utils = Java.loadClass('io.redspace.irons_artifice.utils.Utils')
    const $EntityHit = Java.loadClass('net.minecraft.world.phys.EntityHitResult')
    const $Particles = Java.loadClass('net.minecraft.core.particles.ParticleTypes')
    const $Sounds = Java.loadClass('io.redspace.irons_artifice.registry.IronsArtificeSounds')
    const $Source = Java.loadClass('net.minecraft.sounds.SoundSource')
    const chains = new $WeakHashMap()
    const voltaicShots = new $WeakHashMap()
    // 原版雷电伤害源不携带闪电实体，在雷击事件中按本脚本创建的实体识别。
    const struckByBolt = new $WeakHashMap()

    fire.register('csd:thunderfire_coin_modifier', ['launch', 'chain', 'bolts'], () => 0.2, launch, false)

    // 同一枪的弹丸浅拷贝组件表，共享本次开火的 ON_HIT。换手、拆装和延迟落雷都不重读装备。
    StartupEvents.postInit(() => {
        const core = Item.getItem('irons_artifice:voltaic_core_modifier')
        NativeEvents.onEvent($Priority.LOWEST, $Pre, event => {
            if (!fire.validPlayer(event.getEntity())) return
            const shot = event.getShotProfile()
            if (new $GunContainer(shot.itemStack()).countItem(core) > 0) {
                voltaicShots.put(shot.peek($Components.ON_HIT), true)
            }
        })
    })

    function launch(level, target, velocity) {
        const coin = $Coin.launchSoul(level, target, velocity)
        coin.addTag(coinTag)
        coin.setCustomName(Text.translate(key + 'air'))
        coin.setCustomNameVisible(false)
        const pos = target.getEyePosition()
        level.playSound(null, pos.x, pos.y, pos.z, $Sounds.SOULFIRE_COIN_HIT.get(), $Source.NEUTRAL, 1, 1.45)
        level.sendParticles($Particles.ELECTRIC_SPARK, pos.x, pos.y, pos.z, 12, 0.2, 0.2, 0.2, 0.08)
    }

    // 与电击弹芯的 ChainLightningOnHit 一样，按每格六点绘制已走完的电弧。
    // 只复用粒子，不执行弹芯的额外索敌和伤害回调。
    function arc(level, start, end) {
        if (!start) return
        const steps = Math.min(192, Math.max(1, Math.floor(start.distanceTo(end) * 6)))
        const trail = $Lightning.LIGHTNING_TRAIL.get()
        for (let i = 0; i < steps; i++) {
            let point = start.lerp(end, i / steps)
            $Utils.spawnParticles(level, trail, point.x, point.y, point.z, 1, 0, 0, 0, 0.01, true)
        }
    }

    // 原生电击弹芯固定发出两道电弧。这里只从落雷处向另一个可见目标传导一次。
    function chainLightning(level, player, origin, bolt) {
        const start = origin.getBoundingBox().getCenter()
        const radius = $Chain.RADIUS
        const targets = []
        for (let other of level.getEntitiesWithin(origin.getBoundingBox().inflate(radius))) {
            if (!(other instanceof $Living) || other.getId() === origin.getId() || other.getId() === player.getId()) continue
            if (!other.canBeHitByProjectile() || other.isInvulnerable() || !$Utils.canHarm(player, other)) continue
            if (other.getBoundingBox().getCenter().distanceToSqr(start) >= radius * radius) continue
            if ($Utils.hasLineOfSight(origin, other)) targets.push(other)
        }
        const random = level.getRandom()
        if (!targets.length) {
            // 与电击弹芯一致，周围没有目标时只显示一道散开的电弧。
            arc(level, start, start.add((random.nextFloat() - 0.5) * radius,
                (random.nextFloat() - 0.5) * radius, (random.nextFloat() - 0.5) * radius))
            return
        }
        const other = targets[random.nextInt(targets.length)]
        arc(level, start, other.getBoundingBox().getCenter())
        other.damage(bolt.getDamage() * $Chain.DAMAGE_MULTIPLIER, level.damageSources().indirectMagic(bolt, player))
    }

    NativeEvents.onEvent($Priority.LOWEST, $Struck, event => {
        if (event.isCanceled()) return
        const bolt = event.getLightning()
        const strike = struckByBolt.get(bolt)
        if (!strike) return
        const target = event.getEntity()
        // SoulfireCoin 受到伤害就会消失。跳过本次闪烁和后续落雷对空中硬币的伤害。
        if (target instanceof $Coin) {
            event.setCanceled(true)
            return
        }
        if (!(target instanceof $Living)) return
        event.setCanceled(true)

        // 同一道闪电可能闪烁多次。不同闪电各自独立，每道对每个生物只结算一次。
        const id = target.getId()
        if (strike.targets.has(id)) return
        strike.targets.add(id)

        // 只在该道落雷实际劈中主目标时判定，闪烁、范围溅射和电芯电弧不重复弹币。
        if (strike.roll && id === strike.primary && target.isAlive() && !target.isInvulnerable()) {
            strike.roll(bolt.getLevel(), target, strike.velocity)
        }

        // 仅复现 Entity.thunderHit 的基础引火与雷电伤害，跳过猪、村民、苦力怕等各自的转化逻辑。
        target.setRemainingFireTicks(target.getRemainingFireTicks() + 1)
        if (target.getRemainingFireTicks() === 0) target.igniteForSeconds(8)
        const previous = target.invulnerableTime
        try {
            if (previous > 10) target.invulnerableTime = 0
            target.damage(bolt.getDamage(), bolt.getLevel().damageSources().lightningBolt())
        } finally {
            if (previous > 10) target.invulnerableTime = previous
        }
    })

    // 以刚死亡的目标为中心，只在需要换目标时搜索，不穿墙、不锁定玩家或友军。
    function nextMonster(level, player, origin) {
        const box = origin.getBoundingBox()
        const center = box.getCenter()
        let nearest = null
        let best = retargetRadius * retargetRadius
        for (let other of level.getEntitiesWithin(box.inflate(retargetRadius))) {
            if (!(other instanceof $Mob) || !other.isMonster() || !other.isAlive() || other.isRemoved() ||
                other.isSpectator() || other.isInvulnerable() || !$Utils.canHarm(player, other)) continue
            let distance = other.getBoundingBox().getCenter().distanceToSqr(center)
            if (distance > best || !$Utils.hasLineOfSight(origin, other)) continue
            nearest = other
            best = distance
        }
        return nearest
    }

    // 每道落雷前检查当前目标，包括子弹已击杀目标的第一道。换目标不重置次数和间隔。
    function lightning(level, player, target, count, voltaic, roll, velocity) {
        const server = level.getServer()
        function strike() {
            if (!fire.validPlayer(player) || player.isRemoved() || player.serverLevel() !== level ||
                target.getLevel() !== level || !level.hasChunkAt(target.blockPosition())) return
            if (target.isDeadOrDying()) {
                target = nextMonster(level, player, target)
                if (!target) return
            }
            if (!target.isAlive() || target.isRemoved() || target.isSpectator() || target.isInvulnerable() ||
                !$Utils.canHarm(player, target)) return
            const bolt = level.createEntity('minecraft:lightning_bolt')
            if (!bolt) return
            bolt.setPos(target.getX(), target.getY(), target.getZ())
            bolt.setCause(player)
            bolt.setVisualOnly(false)
            if (roll) {
                bolt.setCustomName(Text.translate('entity.csd.goldfire_lightning'))
                bolt.setCustomNameVisible(false)
            }
            struckByBolt.put(bolt, { targets: new Set(), primary: target.getId(), roll: roll, velocity: velocity })
            if (level.addFreshEntity(bolt) && voltaic && level.getRandom().nextDouble() < 0.5) {
                chainLightning(level, player, target, bolt)
            }
            count--
            if (count > 0) server.scheduleInTicks(strikeInterval, strike)
        }
        strike()
    }

    function beginChain(bullet) {
        const chain = { count: 0, igniteChance: 0, soul: false }
        const voltaic = voltaicShots.containsKey(bullet.getProfile().peek($Components.ON_HIT))
        // 最终命中时读取整条链。每次串联只增加落雷数，不叠乘普通伤害。
        fire.begin(bullet, fire.thunder, 1, (level, projectile, hit, target, player) => {
            arc(level, chain.point, hit.getLocation())
            const roll = chain.gold ? fire.coinRolls(projectile.getProfile()) : null
            lightning(level, player, target, chain.count, voltaic, roll, projectile.getDeltaMovement())
            fire.ignite(level, target, chain.igniteChance)
            if (chain.soul && target.isAlive()) {
                new $SoulFire($Coin.SOUL_FIRE_TICKS).postHit(level, projectile, hit, target)
            }
        })
        return chain
    }

    function inheritEffect(chain, coin, bullet, player) {
        const tags = coin.getTags()
        if (tags.contains(coinTag)) return
        if (tags.contains('csd.blaze_coin')) {
            chain.igniteChance = Math.min(1, chain.igniteChance + 0.5)
        } else if (tags.contains('csd.cursed_coin')) {
            // 每枚诅咒硬币按命中时的余额独立抽奖，余额不足只跳过本枚。
            fire.drawCurse(player)
        } else if (tags.contains('csd.goldfire_coin')) {
            // 串联只强化落雷，不转向玩家，也不直接发放增益。
            chain.gold = true
        } else {
            // 原模组按 SOUL_DAMAGE 结算额外穿甲伤害。先复制，避免影响同枪其他弹丸。
            const shot = bullet.getProfile()
            const soul = shot.peek($Components.SOUL_DAMAGE).copy()
            soul.addModifier(new $Value($Coin.DAMAGE_BONUS, $Operation.ADD))
            shot.components().set($Components.SOUL_DAMAGE, soul)
            chain.soul = true
        }
    }

    // 空中硬币共用 SoulfireCoin 实体。每段就近选择，实际击中后才消耗并计数。
    function nextCoin(origin) {
        const box = origin.getBoundingBox().inflate(chainRadius)
        let best = null
        let nearest = chainRadius * chainRadius
        for (let other of origin.getLevel().getEntitiesWithin(box)) {
            if (!(other instanceof $Coin) || other.getId() === origin.getId() || !fire.available(other)) continue
            let distance = other.distanceToSqr(origin.getX(), origin.getY(), origin.getZ())
            if (distance > nearest || !$Utils.hasLineOfSight(origin, other)) continue
            best = other
            nearest = distance
        }
        return best
    }

    // 目标移动时修正方向。若被抢先击中或已落地，改追附近另一枚，找不到就转回生物。
    NativeEvents.onEvent($TickPre, event => {
        const bullet = event.getEntity()
        if (!(bullet instanceof $Bullet) || bullet.getLevel().isClientSide() || event.isCanceled()) return
        const chain = chains.get(bullet)
        if (!chain) return
        if (bullet.tickCount <= chain.until) {
            if (!fire.available(chain.next) || !$Utils.hasLineOfSight(bullet, chain.next)) {
                chain.next = nextCoin(bullet)
            }
            if (chain.next) {
                fire.steer(bullet, bullet.position(), chain.next)
                return
            }
        }
        chains.remove(bullet)
        const player = bullet.getOwner()
        const target = chain.target
        if (target && target.isAlive() && target.getLevel() === bullet.getLevel() && fire.validPlayer(player) &&
            $Utils.canHarm(player, target) && $Utils.hasLineOfSight(bullet, target)) {
            fire.steer(bullet, bullet.position(), target)
        }
    })

    // 优先接管整条链，避免原硬币处理器再次消费同一枚硬币或改变弹射方向。
    NativeEvents.onEvent($Priority.HIGHEST, $Impact, event => {
        if (event.isCanceled()) return
        const bullet = event.getBullet()
        if (bullet.getLevel().isClientSide()) return
        const started = bullet.getTags().contains(fire.thunder)
        const hit = event.getRayTraceResult()
        const coin = hit instanceof $EntityHit ? hit.getEntity() : null
        if (!(coin instanceof $Coin)) {
            if (started) chains.remove(bullet)
            return
        }
        if (!started && !coin.getTags().contains(coinTag)) return
        event.setCanceled(true)
        const player = bullet.getOwner()
        let chain = chains.get(bullet)
        if (!fire.available(coin) || !fire.validPlayer(player) || (!chain && fire.redirected(bullet))) {
            bullet.markPierced(coin)
            return
        }

        if (!chain) chain = beginChain(bullet)
        arc(coin.getLevel(), chain.point, hit.getLocation())
        chain.point = hit.getLocation()
        chain.count++
        chain.target = coin.findRedirectTarget(player)
        inheritEffect(chain, coin, bullet, player)
        chain.next = player.isAlive() ? nextCoin(coin) : null
        if (chain.next) {
            chain.until = bullet.tickCount + 6
            chains.put(bullet, chain)
        } else {
            chains.remove(bullet)
        }
        fire.bounce(event, coin, chain.next || chain.target, chain.count)
    })
})()
