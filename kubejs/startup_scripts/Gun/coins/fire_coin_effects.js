// priority: 10
;(function registerFireCoinEffects() {
    const $ModifierItem = Java.loadClass('io.redspace.irons_artifice.modifier.ModifierItem')
    const $StackModifier = Java.loadClass('io.redspace.irons_artifice.modifier.ValueStackModifier')
    const $Properties = Java.loadClass('net.minecraft.world.item.Item$Properties')
    const $HashMap = Java.loadClass('java.util.HashMap')
    const $Tooltip = Java.loadClass('net.neoforged.neoforge.event.entity.player.ItemTooltipEvent')
    const $Translatable = Java.loadClass('net.minecraft.network.chat.contents.TranslatableContents')
    const $Pre = Java.loadClass('io.redspace.irons_artifice.api.GunShootEvent$Pre')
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
    const $Sounds = Java.loadClass('io.redspace.irons_artifice.registry.IronsArtificeSounds')
    const $Source = Java.loadClass('net.minecraft.sounds.SoundSource')

    const penalty = new $Value(-0.75, $Operation.MULTIPLY_TOTAL)
    const blaze = 'csd.blaze_coin_redirected'
    const thunder = 'csd.thunderfire_coin_redirected'

    function validPlayer(player) {
        return player instanceof $ServerPlayer && !(player instanceof $FakePlayer) && player.isAlive() && !player.isSpectator()
    }

    function redirected(bullet) {
        const tags = bullet.getTags()
        return tags.contains(blaze) || tags.contains(thunder) || tags.contains('csd.cursed_coin_redirected') ||
            bullet.getProfile().value($Components.SOUL_DAMAGE) > 0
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
            for (const line of linesToShow) {
                lines.add(index++, Text.translate(key + line))
            }
        })

        NativeEvents.onEvent($Pre, event => {
            if (!validPlayer(event.getEntity())) return
            const shot = event.getShotProfile()
            const count = new $GunContainer(shot.itemStack()).countItem(item)
            if (!count) return
            if (reduceDamage) shot.modifyValue($Components.DAMAGE, penalty)
            const chance = chanceForCount(count)
            // 一枪共享一次判定，散弹、穿透和弹射都不能反复刷币。
            let claimed = false
            shot.modify($Components.ON_HIT, effects => {
                effects.add((level, bullet, hit, hits) => {
                    if (claimed || !(hit instanceof $EntityHit) || !(hit.getEntity() instanceof $Living)) return
                    if (redirected(bullet)) return
                    claimed = true
                    if (level.getRandom().nextDouble() < chance) launch(level, hit.getEntity(), bullet.getDeltaMovement())
                })
            })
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
        const aim = target instanceof $Coin ? direction.normalize() :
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
        // 当刻绘制的是来路，下一刻再增强出射段。
        bullet.getPersistentData().putInt('csd_fire_trail_stage', stage)
        bullet.addTag('csd.fire_coin_pending_trail')
        const pitch = 0.9 + 1.05 * (1 - Math.pow(0.82, stage - 1))
        level.playSound(null, point.x, point.y, point.z, $Sounds.BULLET_IMPACT_RICOCHET.get(), $Source.NEUTRAL, 2, pitch)
        level.playSound(null, point.x, point.y, point.z, $Sounds.SOULFIRE_COIN_HIT.get(), $Source.NEUTRAL, 2, pitch)
        const sparks = bullet.getTags().contains(thunder) ? $Particles.ELECTRIC_SPARK : $Particles.FLAME
        level.sendParticles(sparks, point.x, point.y, point.z, Math.min(32, 8 + 3 * stage), 0.18, 0.18, 0.18, 0.06)
    }

    global.csdFireCoins = {
        register: register, begin: begin, bounce: bounce, steer: steer, available: available, ignite: ignite,
        validPlayer: validPlayer, redirected: redirected, blaze: blaze, thunder: thunder
    }
})()
