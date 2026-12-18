;(function registerSeekDeep() {
    const id = 'csd:seekdeep'
    const key = 'item.csd.seekdeep.'
    const $Modifier = Java.loadClass('io.redspace.irons_artifice.modifier.ModifierItem')
    const $StackModifier = Java.loadClass('io.redspace.irons_artifice.modifier.ValueStackModifier')
    const $Properties = Java.loadClass('net.minecraft.world.item.Item$Properties')
    const $HashMap = Java.loadClass('java.util.HashMap')
    // c 鳕鱼、s 鲑鱼、t 热带鱼、p 河豚。客户端提示和服务端结算共用同一张表。
    const tiers = global.seekDeepTiers = [
        { fps: 0,   bonus: 5,  cooldown: 60, fish: 'c' },
        { fps: 30,  bonus: 10, cooldown: 50, fish: 'cc' },
        { fps: 60,  bonus: 20, cooldown: 40, fish: 'ccs' },
        { fps: 90,  bonus: 30, cooldown: 30, fish: 'cccss' },
        { fps: 144, bonus: 40, cooldown: 20, fish: 'cccsstt' },
        { fps: 240, bonus: 50, cooldown: 15, fish: 'cccssstttp' }
    ]
    StartupEvents.registry('item', event => {
        event.createCustom(id, () => new $Modifier(new $Properties(), new $StackModifier(new $HashMap())))
    })

    const $ServerPlayer = Java.loadClass('net.minecraft.server.level.ServerPlayer')
    const $FakePlayer = Java.loadClass('net.neoforged.neoforge.common.util.FakePlayer')
    const $Living = Java.loadClass('net.minecraft.world.entity.LivingEntity')
    const $Mob = Java.loadClass('net.minecraft.world.entity.Mob')
    const $Hit = Java.loadClass('net.minecraft.world.phys.EntityHitResult')
    const $Tag = Java.loadClass('net.minecraft.nbt.CompoundTag')
    const $Effects = Java.loadClass('net.minecraft.world.effect.MobEffects')
    const $Effect = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
    const $Sounds = Java.loadClass('net.minecraft.sounds.SoundEvents')
    const $Particles = Java.loadClass('net.minecraft.core.particles.ParticleTypes')
    const $Channel = Java.loadClass('net.minecraft.sounds.SoundSource')
    const $Registries = Java.loadClass('net.minecraft.core.registries.Registries')
    const $Key = Java.loadClass('net.minecraft.resources.ResourceKey')
    const $Location = Java.loadClass('net.minecraft.resources.ResourceLocation')
    const $DamageSource = Java.loadClass('net.minecraft.world.damagesource.DamageSource')
    const $Utils = Java.loadClass('io.redspace.irons_artifice.utils.Utils')
    const damageKey = $Key.create($Registries.DAMAGE_TYPE, $Location.parse(id))
    let nextWave = 0

    function eligible(player, entity) {
        if (entity.getId() === player.getId() || entity.isSpectator() || entity.isInvulnerable()) return false
        if (entity.isOnSameTeam(player) || player.isOnSameTeam(entity)) return false
        return !(entity instanceof $ServerPlayer) || (!entity.isCreative() && player.canHarmPlayer(entity))
    }

    function valid(player, entity) {
        return entity.getLevel() === player.serverLevel() && !entity.isRemoved() &&
            eligible(player, entity) && $Utils.canHarm(player, entity)
    }

    // 沿用魂火硬币的可伤害及视线判定。自动索敌只选怪物或正在攻击玩家的生物。
    function nearby(player, center, radius) {
        const targets = []
        const box = center.getBoundingBox().inflate(radius)
        const x = center.getX()
        const y = center.getY()
        const z = center.getZ()
        for (let e of player.serverLevel().getEntitiesWithin(box)) {
            if (!(e instanceof $Mob) || !valid(player, e)) continue
            if (!e.isMonster() && e.getTarget() !== player) continue
            if (e.distanceToSqr(x, y, z) > radius * radius) continue
            if (e === center || $Utils.hasLineOfSight(center, e)) targets.push(e)
        }
        return targets.sort((a, b) => a.distanceToSqr(x, y, z) - b.distanceToSqr(x, y, z))
    }

    function sound(level, target, event, volume, pitch, height) {
        level.playSound(null, target.getX(), target.getY() + (height || 0), target.getZ(), event, $Channel.PLAYERS, volume, pitch)
    }

    // 同一群鱼仅在改锁时补发目标，不重播出水动画。
    function announce(player, center, fish, targets, glitch, duration, wave, redirect) {
        const packet = new $Tag()
        packet.putInt('wave', wave)
        packet.putBoolean('redirect', redirect)
        packet.putDouble('yaw', Math.atan2(center.getZ() - player.getZ(), player.getX() - center.getX()))
        packet.putString('fish', fish)
        packet.putInt('glitch', glitch)
        packet.putInt('duration', duration)
        packet.putDouble('x', center.getX())
        packet.putDouble('y', center.getY())
        packet.putDouble('z', center.getZ())
        for (let i = 0; i < targets.length; i++) packet.putInt('target' + i, targets[i].getId())
        for (let viewer of player.serverLevel().getPlayers()) {
            if (viewer.distanceToSqr(center.getX(), center.getY(), center.getZ()) <= 64 * 64) {
                viewer.sendData('csd_seekdeep_wave', packet)
            }
        }
    }

    function applyWave(player, center, fish, targets, glitch, damage) {
        const level = player.serverLevel()
        const whale = fish === 'w'
        const ticks = whale ? 24 : 12
        const wave = ++nextWave
        const active = () => player.isAlive() && !player.isRemoved() && player.serverLevel() === level && center.getLevel() === level
        announce(player, center, fish, targets, glitch, ticks, wave, false)
        sound(level, center, whale ? $Sounds.DOLPHIN_SPLASH : $Sounds.FISHING_BOBBER_SPLASH,
            whale ? 1.2 : 0.48, whale ? 0.8 : 1.3)

        // 出水后再锁敌。保留活着的原目标，失效时就近改追，仍使用金鲸的 6 格范围。
        level.getServer().scheduleInTicks(whale ? 8 : 5, () => {
            if (!active()) return
            let changed = false
            let redirects = new Map()
            for (let i = 0; i < targets.length; i++) {
                let old = targets[i]
                if (old.getLevel() !== level || valid(player, old)) continue
                if (!redirects.has(old)) {
                    let next = nearby(player, old, 6)[0]
                    if (!next && valid(player, center) && old.distanceToSqr(center.getX(), center.getY(), center.getZ()) <= 36
                        && $Utils.hasLineOfSight(old, center)) next = center
                    redirects.set(old, next)
                }
                if (!redirects.get(old)) continue
                targets[i] = redirects.get(old)
                changed = true
            }
            if (changed) announce(player, center, fish, targets, glitch, ticks, wave, true)
            let flop = whale || fish.includes('s') ? $Sounds.SALMON_FLOP : $Sounds.COD_FLOP
            if (fish === 'p') flop = $Sounds.PUFFER_FISH_FLOP
            if (fish === 't') flop = $Sounds.TROPICAL_FISH_FLOP
            sound(level, targets[0], flop, whale ? 1.4 : 0.55, whale ? 0.68 : 1.1, whale ? 8 : 1)
        })

        level.getServer().scheduleInTicks(ticks, () => {
            if (!active()) return
            const holder = level.registryAccess().registryOrThrow($Registries.DAMAGE_TYPE).getHolderOrThrow(damageKey)
            // 两参形式与 (Holder, Vec3) 在 Rhino 中歧义。显式传入直接来源和归属玩家。
            const source = new $DamageSource(holder, player, player)
            const impact = targets[0]
            if (impact.getLevel() === level) {
                sound(level, impact, whale ? $Sounds.PLAYER_SPLASH_HIGH_SPEED : $Sounds.GENERIC_SPLASH,
                    whale ? 1.8 : 0.65, whale ? 0.72 : 1.15)
            }
            if (whale) {
                if (impact.getLevel() !== level) return
                let victims = nearby(player, impact, 5)
                if (valid(player, impact) && !victims.includes(impact)) victims.push(impact)
                for (let victim of victims) {
                    victim.damage(damage * 2, source)
                    if (victim.isAlive()) victim.addEffect(new $Effect($Effects.MOVEMENT_SLOWDOWN, 60, 2), player)
                }
                return
            }
            // 按目标合并数值伤害，避免同一帧里多条鱼彼此覆盖。特殊效果仍逐条处理。
            const hits = new Map()
            for (let i = 0; i < fish.length; i++) {
                let target = targets[i]
                if (!valid(player, target)) continue
                let kind = fish.charAt(i)
                let amount = hits.get(target) || 0
                if (kind === 'c') amount += damage * 0.10
                if (kind === 's') {
                    amount += damage * 0.15
                    target.knockback(0.35, player.getX() - target.getX(), player.getZ() - target.getZ())
                }
                if (kind === 't') {
                    if (glitch === 4) amount += 1
                    else {
                        let debuffs = [$Effects.MOVEMENT_SLOWDOWN, $Effects.WEAKNESS, $Effects.POISON]
                        target.addEffect(new $Effect(debuffs[player.getRandom().nextInt(3)], 60, 0), player)
                    }
                }
                if (kind === 'p') {
                    sound(level, target, $Sounds.PUFFER_FISH_BLOW_UP, 0.8, 1)
                    let poisoned = nearby(player, target, 3)
                    if (!poisoned.includes(target)) poisoned.push(target)
                    for (let mob of poisoned) mob.addEffect(new $Effect($Effects.POISON, 80, 1), player)
                }
                if (amount > 0) hits.set(target, amount)
            }
            hits.forEach((amount, target) => target.damage(amount, source))
        })
    }

    function summon(player, center, tier, low, damage) {
        const data = player.getPersistentData()
        const state = data.getCompound('PlayerPersisted')
        const count = state.getInt('csd_seekdeep_count')
        // 第 30 条之后的下一次命中独立释放鲸落，不用等鱼群冷却。保留溢出数量。
        if (count >= 30) {
            state.putInt('csd_seekdeep_count', count - 30)
            data.put('PlayerPersisted', state)
            applyWave(player, center, 'w', [center], 0, damage)
            return
        }
        const now = Number(player.serverLevel().getLevelData().getGameTime())
        if (now < Number(data.getLong('csd_seekdeep_next'))) return
        data.putLong('csd_seekdeep_next', now + tier.cooldown)
        const random = player.getRandom()
        const glitch = low && random.nextInt(4) === 0 ? 1 + random.nextInt(4) : 0
        const fish = glitch ? 'cspt'.charAt(glitch - 1) : tier.fish
        if (glitch) player.displayClientMessage(Text.translate(key + 'glitch.' + random.nextInt(5)), true)
        const pool = [center]
        if (fish.length > 1 || !center.isAlive()) {
            for (let mob of nearby(player, center, 6)) {
                if (mob.getId() !== center.getId()) pool.push(mob)
            }
        }
        if (!center.isAlive() && pool.length > 1) pool.shift()
        const targets = []
        for (let i = 0; i < fish.length; i++) targets.push(pool[i % pool.length])
        state.putInt('csd_seekdeep_count', count + fish.length)
        data.put('PlayerPersisted', state)
        applyWave(player, center, fish, targets, glitch, damage)
    }

    // 只在实际开火时冒一次气泡。离水后用破裂粒子，普通气泡在空气中会立即消失。
    function bubbles(level, shooter) {
        const eye = shooter.getEyePosition()
        const look = shooter.getLookAngle()
        const particle = shooter.isInWater() ? $Particles.BUBBLE : $Particles.BUBBLE_POP
        level.sendParticles(particle, eye.x + look.x * 1.1, eye.y + look.y * 1.1 - 0.16, eye.z + look.z * 1.1,
            8, 0.13, 0.09, 0.13, 0.045)
    }

    StartupEvents.postInit(() => {
        const $Pre = Java.loadClass('io.redspace.irons_artifice.api.GunShootEvent$Pre')
        const $GunContainer = Java.loadClass('io.redspace.irons_artifice.menu.GunContainer')
        const $Components = Java.loadClass('io.redspace.irons_artifice.data.ShotComponents')
        const $Value = Java.loadClass('io.redspace.irons_artifice.data.ValueModifier')
        const $Operation = Java.loadClass('io.redspace.irons_artifice.data.ValueModifier$Operation')
        const item = Item.getItem(id)
        NativeEvents.onEvent($Pre, event => {
            const player = event.getEntity()
            if (!(player instanceof $ServerPlayer) || player instanceof $FakePlayer || !player.isAlive()) return
            const shot = event.getShotProfile()
            if (new $GunContainer(shot.itemStack()).countItem(item) === 0) return
            const sample = player.getPersistentData().getCompound('csd_seekdeep_sample')
            const age = player.tickCount - sample.getInt('tick')
            const fps = age >= 0 && age <= 240 ? sample.getInt('fps') : 0
            let tier = tiers[0]
            for (let entry of tiers) if (fps >= entry.fps) tier = entry
            shot.modifyValue($Components.DAMAGE, new $Value(tier.bonus / 100, $Operation.MULTIPLY_TOTAL))
            shot.modify($Components.ON_SHOT, effects => {
                effects.add(bubbles)
            })
            let triggered = false
            shot.modify($Components.POST_HIT_EFFECTS, effects => {
                effects.add((level, bullet, hit, target) => {
                    if (triggered || !(hit instanceof $Hit) || !(target instanceof $Living)) return
                    if (target.getId() !== hit.getEntity().getId() || !eligible(player, target)) return
                    if (player.isRemoved() || !player.isAlive() || player.serverLevel() !== level) return
                    const damage = bullet.resolveDamage()
                    if (!(damage > 0) || !isFinite(damage)) return
                    triggered = true
                    summon(player, target, tier, fps > 0 && fps < 15, damage)
                })
            })
        })
    })
})()
