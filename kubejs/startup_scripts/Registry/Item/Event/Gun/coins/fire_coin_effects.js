// priority: 10
;(function registerFireCoinEffects() {
    const $ModifierItem = Java.loadClass('io.redspace.irons_artifice.modifier.ModifierItem')
    const $StackModifier = Java.loadClass('io.redspace.irons_artifice.modifier.ValueStackModifier')
    const $Properties = Java.loadClass('net.minecraft.world.item.Item$Properties')
    const $HashMap = Java.loadClass('java.util.HashMap')
    const $WeakHashMap = Java.loadClass('java.util.WeakHashMap')
    const $Tooltip = Java.loadClass('net.neoforged.neoforge.event.entity.player.ItemTooltipEvent')
    const $Translatable = Java.loadClass('net.minecraft.network.chat.contents.TranslatableContents')
    const $Pre = Java.loadClass('io.redspace.irons_artifice.api.GunShootEvent$Pre')
    const $Impact = Java.loadClass('io.redspace.irons_artifice.api.BulletImpactEvent')
    const $Priority = Java.loadClass('net.neoforged.bus.api.EventPriority')
    const $SoulToken = Java.loadClass('io.redspace.irons_artifice.data.SoulToken')
    const $GunContainer = Java.loadClass('io.redspace.irons_artifice.menu.GunContainer')
    const $Components = Java.loadClass('io.redspace.irons_artifice.data.ShotComponents')
    const $Value = Java.loadClass('io.redspace.irons_artifice.data.ValueModifier')
    const $Operation = Java.loadClass('io.redspace.irons_artifice.data.ValueModifier$Operation')
    const $HitState = Java.loadClass('io.redspace.irons_artifice.entity.Bullet$HitState')
    const $Coin = Java.loadClass('io.redspace.irons_artifice.entity.SoulfireCoin')
    const $Utils = Java.loadClass('io.redspace.irons_artifice.utils.Utils')
    const $EntityHit = Java.loadClass('net.minecraft.world.phys.EntityHitResult')
    const $Living = Java.loadClass('net.minecraft.world.entity.LivingEntity')
    const $ServerPlayer = Java.loadClass('net.minecraft.server.level.ServerPlayer')
    const $FakePlayer = Java.loadClass('net.neoforged.neoforge.common.util.FakePlayer')
    const $Particles = Java.loadClass('net.minecraft.core.particles.ParticleTypes')
    const $Dust = Java.loadClass('net.minecraft.core.particles.DustParticleOptions')
    const $Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
    const $Sounds = Java.loadClass('io.redspace.irons_artifice.registry.IronsArtificeSounds')
    const $Source = Java.loadClass('net.minecraft.sounds.SoundSource')

    const penalty = new $Value(-0.75, $Operation.MULTIPLY_TOTAL)
    const blaze = 'csd.blaze_coin_redirected'
    const thunder = 'csd.thunderfire_coin_redirected'
    const gold = 'csd.goldfire_coin_redirected'
    const goldParticle = new $Dust($Vec3.fromRGB24(0xFFCE38).toVector3f(), 1.0)
    const shots = new $WeakHashMap()

    function validPlayer(player) {
        return player instanceof $ServerPlayer && !(player instanceof $FakePlayer) && player.isAlive() && !player.isSpectator()
    }

    function redirected(bullet, allowSoul) {
        const tags = bullet.getTags()
        return tags.contains(blaze) || tags.contains(thunder) || tags.contains(gold) || tags.contains('csd.cursed_coin_redirected') ||
            (!allowSoul && bullet.getProfile().value($Components.SOUL_DAMAGE) > 0)
    }

    // 同枪弹丸共享 ON_HIT。记录开火时的配件和概率，延迟落雷不再读取手持物品。
    function addLaunch(shot, id, chance, launch) {
        const entry = { chance: chance, launch: launch }
        let claimed = false
        const rolled = 'csd.goldfire_roll.' + id.replace(':', '.')
        shot.modify($Components.ON_HIT, effects => {
            const key = shot.peek($Components.ON_HIT)
            let plan = shots.get(key)
            if (!plan) {
                plan = { gold: false, entries: [] }
                shots.put(key, plan)
            }
            if (id === 'csd:goldfire_coin_modifier') plan.gold = true
            plan.entries.push(entry)
            effects.add((level, bullet, hit, hits) => {
                if (!(hit instanceof $EntityHit) || !(hit.getEntity() instanceof $Living)) return
                if (plan.gold && redirected(bullet)) {
                    // 装备金火时，每颗实际弹射的子弹都有一次新机会，穿透后不重复判定。
                    if (bullet.getTags().contains(rolled)) return
                    bullet.addTag(rolled)
                } else if (claimed || redirected(bullet, id === 'csd:cursed_coin')) return
                claimed = true
                if (level.getRandom().nextDouble() < chance) launch(level, hit.getEntity(), bullet.getDeltaMovement())
            })
        })
    }

    function rollSoul(level, chance) {
        return Math.floor(chance) + (level.getRandom().nextDouble() < chance % 1 ? 1 : 0)
    }

    // 原模组的魂火弹射会移除 SOUL_TOKEN。仅为本弹丸重抽一次，交给原生 ON_HIT 消费。
    NativeEvents.onEvent($Priority.LOWEST, $Impact, event => {
        if (event.isCanceled()) return
        const hit = event.getRayTraceResult()
        if (!(hit instanceof $EntityHit) || !(hit.getEntity() instanceof $Living)) return
        const bullet = event.getBullet()
        const level = bullet.getLevel()
        if (level.isClientSide() || bullet.getTags().contains('csd.goldfire_roll.soul')) return
        const shot = bullet.getProfile()
        const plan = shots.get(shot.peek($Components.ON_HIT))
        if (!plan || !plan.gold || !redirected(bullet)) return
        const chance = shot.value($Components.SOUL_CHANCE)
        if (chance <= 0) return
        bullet.addTag('csd.goldfire_roll.soul')
        const count = rollSoul(level, chance)
        shot.components().set($Components.SOUL_TOKEN, count > 0 ? $SoulToken.available(count) : $SoulToken.spent())
    })

    // 接住回弹和金色落雷只复用弹币判定，避免再执行一遍伤害、爆炸或召雷回调。
    function coinRolls(shot) {
        const plan = shots.get(shot.peek($Components.ON_HIT))
        const soul = shot.value($Components.SOUL_CHANCE)
        return (level, target, velocity) => {
            if (plan) {
                for (let entry of plan.entries) {
                    if (level.getRandom().nextDouble() < entry.chance) entry.launch(level, target, velocity)
                }
            }
            if (soul > 0) {
                const count = rollSoul(level, soul)
                for (let i = 0; i < count; i++) $Coin.launchSoul(level, target, velocity)
            }
        }
    }

    function register(id, linesToShow, chanceForCount, launch, reduceDamage) {
        const key = 'item.' + id.replace(':', '.') + '.'
        let item

        StartupEvents.registry('item', event => {
            event.createCustom(id, () => new $ModifierItem(
                new $Properties().stacksTo(1), new $StackModifier(new $HashMap())
            ))
        })
        StartupEvents.postInit(() => {
            item = Item.getItem(id)
        })

        NativeEvents.onEvent($Tooltip, event => {
            if (event.getItemStack().id !== id) return
            const lines = event.getToolTip()
            let index = Math.min(1, lines.size())
            for (let i = 0; i < lines.size(); i++) {
                let content = lines.get(i).getContents()
                if (content instanceof $Translatable && String(content.getKey()) === 'irons_artifice.tooltip.when_used_as_modifier') {
                    index = i + 1
                    break
                }
            }
            for (let line of linesToShow) {
                lines.add(index++, Text.translate(key + line))
            }
        })

        NativeEvents.onEvent($Pre, event => {
            if (!validPlayer(event.getEntity())) return
            const shot = event.getShotProfile()
            const count = new $GunContainer(shot.itemStack()).countItem(item)
            if (!count) return
            if (reduceDamage) shot.modifyValue($Components.DAMAGE, penalty)
            addLaunch(shot, id, chanceForCount(count), launch)
        })
    }

    function available(coin) {
        return !coin.isRemoved() && !coin.isInvulnerable() && !coin.onGround()
    }

    function fireRing(level, target) {
        const center = target.getBoundingBox().getCenter()
        const radius = Math.max(0.65, target.getBbWidth() * 0.6 + 0.25)
        for (let i = 0; i < 24; i++) {
            let angle = i * Math.PI / 12
            level.sendParticles($Particles.FLAME, center.x + Math.cos(angle) * radius, center.y,
                center.z + Math.sin(angle) * radius, 1, 0, 0, 0, 0.012)
        }
    }

    // 命中效果跟随弹丸，在最终直击生物时仅结算一次。火环本身不造成伤害。
    function begin(bullet, tag, multiplier, onDirectHit) {
        bullet.addTag(tag)
        const shot = bullet.getProfile()
        // 只在起手时处理直击惩罚和烈火连击，后续弹射保留沿途获得的修正。
        const damage = shot.peek($Components.DAMAGE).copy()
        damage.modifiers().removeIf(modifier => modifier === penalty)
        if (multiplier !== 1) damage.addModifier(new $Value(multiplier - 1, $Operation.MULTIPLY_TOTAL))
        shot.components().set($Components.DAMAGE, damage)
        const effects = shot.peek($Components.POST_HIT_EFFECTS).copy()
        let done = false
        effects.add((level, projectile, hit, target) => {
            if (done || !(hit instanceof $EntityHit) || !(target instanceof $Living)) return
            if (hit.getEntity().getId() !== target.getId()) return
            done = true
            fireRing(level, target)
            const player = projectile.getOwner()
            if (!validPlayer(player) || target.isInvulnerable() || target.isSpectator()) return
            if (target.isAlive() && !$Utils.canHarm(player, target)) return
            onDirectHit(level, projectile, hit, target, player)
        })
        shot.components().set($Components.POST_HIT_EFFECTS, effects)
    }

    function ignite(level, target, chance) {
        if (chance > 0 && target.isAlive() && !target.fireImmune() && level.getRandom().nextDouble() < chance) {
            target.igniteForSeconds(3)
        }
    }

    function steer(bullet, point, target) {
        const direction = target.getBoundingBox().getCenter().subtract(point)
        const aim = target instanceof $Coin || bullet.getTags().contains(gold) ? direction.normalize() :
            $Utils.directionWithinCone(direction, $Coin.REDIRECT_SPREAD_DEGREES, bullet.getRandom())
        const speed = Math.min(bullet.getDeltaMovement().length(), $Coin.REDIRECT_MAX_SPEED)
        bullet.setDeltaMovement(aim.scale(speed))
        bullet.hasImpulse = true
    }

    function bounce(event, coin, target, stage) {
        const bullet = event.getBullet()
        const point = event.getRayTraceResult().getLocation()
        const level = coin.getLevel()
        coin.discard()
        if (target) {
            steer(bullet, point, target)
            bullet.clearPierced()
            event.setHitState($HitState.STOP)
        } else {
            event.setHitState($HitState.CONTINUE)
        }
        // 金火回弹自行绘制轨迹，其余弹丸在下一刻增强出射段。
        if (!bullet.getTags().contains(gold)) {
            bullet.getPersistentData().putInt('csd_fire_trail_stage', stage)
            bullet.addTag('csd.fire_coin_pending_trail')
        }
        const pitch = 0.9 + 1.05 * (1 - Math.pow(0.82, stage - 1))
        level.playSound(null, point.x, point.y, point.z, $Sounds.BULLET_IMPACT_RICOCHET.get(), $Source.NEUTRAL, 2, pitch)
        level.playSound(null, point.x, point.y, point.z, $Sounds.SOULFIRE_COIN_HIT.get(), $Source.NEUTRAL, 2, pitch)
        const sparks = bullet.getTags().contains(thunder) ? $Particles.ELECTRIC_SPARK :
            bullet.getTags().contains(gold) ? goldParticle : $Particles.FLAME
        level.sendParticles(sparks, point.x, point.y, point.z, Math.min(32, 8 + 3 * stage), 0.18, 0.18, 0.18, 0.06)
    }

    global.csdFireCoins = {
        register: register, begin: begin, bounce: bounce, steer: steer, available: available, ignite: ignite,
        validPlayer: validPlayer, redirected: redirected, blaze: blaze, thunder: thunder,
        gold: gold, goldParticle: goldParticle, addLaunch: addLaunch, coinRolls: coinRolls
    }
})()
