;(function prospectorRaid() {
    // Rhino 2101.2.8 会复用循环中的 const 绑定，循环变量及循环体内的局部变量用 let。
    const itemId = 'csd:prospector_raid'
    const raidTag = 'csd.prospector_raid'
    const chapterQuest = '7415487007373109' // 发放「第一章」队伍阶段的任务
    const waves = [{ husks: 10, skeletons: 0 }, { husks: 3, skeletons: 2 }]
    const raids = global.csdDefense.battles(itemId)
    const prepareTicks = 300
    const victoryDelay = 40
    const resultTicks = 600
    const timeout = 48000
    const viewRadius = 96
    const step = 2

    StartupEvents.registry('item', event => {
        event.create(itemId).texture('csd:item/prospector_raid').maxStackSize(1)
            .tooltip(Text.translate('item.csd.prospector_raid.hint'))
    })

    const Click = Java.loadClass('net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$RightClickItem')
    const Result = Java.loadClass('net.minecraft.world.InteractionResult')
    const ServerPlayer = Java.loadClass('net.minecraft.server.level.ServerPlayer')
    const FakePlayer = Java.loadClass('net.neoforged.neoforge.common.util.FakePlayer')
    const Tick = Java.loadClass('net.neoforged.neoforge.event.tick.ServerTickEvent$Post')
    const Stop = Java.loadClass('net.neoforged.neoforge.event.server.ServerStoppingEvent')
    const Join = Java.loadClass('net.neoforged.neoforge.event.entity.EntityJoinLevelEvent')
    const Quests = Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile')
    const Types = Java.loadClass('net.minecraft.world.entity.EntityType')
    const Slot = Java.loadClass('net.minecraft.world.entity.EquipmentSlot')
    const Attributes = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
    const Pos = Java.loadClass('net.minecraft.core.BlockPos')
    const Direction = Java.loadClass('net.minecraft.core.Direction')
    const Difficulty = Java.loadClass('net.minecraft.world.Difficulty')
    const BossBar = Java.loadClass('net.minecraft.server.level.ServerBossEvent')
    const Color = Java.loadClass('net.minecraft.world.BossEvent$BossBarColor')
    const Overlay = Java.loadClass('net.minecraft.world.BossEvent$BossBarOverlay')
    const Sounds = Java.loadClass('net.minecraft.sounds.SoundEvents')
    const Source = Java.loadClass('net.minecraft.sounds.SoundSource')
    const SoundPacket = Java.loadClass('net.minecraft.network.protocol.game.ClientboundSoundPacket')
    const SoundAt = Java.loadClass('net.neoforged.neoforge.event.PlayLevelSoundEvent$AtPosition')
    const Effect = Java.loadClass('net.minecraft.world.effect.MobEffectInstance')
    const Effects = Java.loadClass('net.minecraft.world.effect.MobEffects')
    const Conversion = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingConversionEvent$Pre')

    function notice(player, message) {
        player.displayClientMessage(Text.of('§6[淘金者袭击] §r' + message), false)
    }

    function unlocked(team) {
        // 避免把 64 位任务 ID 转成 JS 浮点数。
        let done = false
        Quests.INSTANCE.forAllQuests(quest => {
            if (String(quest.getCodeString()).toUpperCase() === chapterQuest) done = team.isCompleted(quest)
        })
        return done
    }

    // 每场独立的服务端血条。战场跟随召唤者，结算期间固定在最后的位置。
    function inRange(raid, player) {
        return !player.isRemoved() && !player.isSpectator() && player.serverLevel() === raid.level &&
            player.distanceToSqr(raid.x, raid.y, raid.z) <= viewRadius * viewRadius
    }

    function syncViewers(raid) {
        for (let old of raid.viewers) {
            if (!inRange(raid, old)) raid.bar.removePlayer(old)
        }
        const nearby = []
        for (let player of raid.level.getPlayers()) {
            if (player instanceof FakePlayer || !inRange(raid, player)) continue
            nearby.push(player)
            if (!raid.bar.getPlayers().contains(player)) raid.bar.addPlayer(player)
        }
        raid.viewers = nearby
    }

    function display(raid, suffix, progress) {
        const title = '淘金者袭击 · 第 ' + (raid.index + 1) + '/' + waves.length + ' 波 · ' + suffix
        if (title !== raid.title) {
            raid.bar.setName(Text.of(title))
            raid.title = title
        }
        const value = Math.max(0, Math.min(1, progress))
        if (raid.progress !== value) {
            raid.bar.setProgress(value)
            raid.progress = value
        }
    }

    function prepare(raid) {
        raid.phase = 'prepare'
        raid.age = 0
        display(raid, '准备中 ' + prepareTicks / 20 + ' 秒', 0)
    }

    function combatBar(raid) {
        let health = 0
        for (let mob of raid.mobs) health += mob.getHealth()
        display(raid, '剩余 ' + raid.mobs.length + ' 只', health / raid.startHealth)
    }

    // 将号角声投到每个听者朝向来袭点的 13 格处，远处也能听清方向。
    function horn(raid, first) {
        const seed = raid.level.getServer().getTickCount()
        for (let player of raid.viewers) {
            let dx = first.getX() - player.getX()
            let dz = first.getZ() - player.getZ()
            let k = 13 / Math.max(1, Math.sqrt(dx * dx + dz * dz))
            player.connection.send(new SoundPacket(Sounds.RAID_HORN, Source.NEUTRAL,
                player.getX() + dx * k, player.getY(), player.getZ() + dz * k, 64, 1, seed))
        }
    }

    // 每波从同一个方向接近。地形受阻时先换方向，再缩短距离。
    function place(raid, mob, centerX, centerZ, used) {
        const level = raid.level
        const p = raid.player
        for (let attempt = 0; attempt < 20; attempt++) {
            let x = centerX + Math.floor(Math.random() * 7) - 3
            let z = centerZ + Math.floor(Math.random() * 7) - 3
            let key = x + ',' + z
            if (used[key]) continue
            for (let dy of [0, 1, -1, 2, -2, 3, -3, 4, -4]) {
                let y = Math.floor(p.getY()) + dy
                let floor = new Pos(x, y - 1, z)
                if (dy === 0 && (!level.hasChunkAt(floor) || !level.isPositionEntityTicking(floor))) break
                if (!level.getBlockState(floor).isFaceSturdy(level, floor, Direction.UP)) continue
                mob.setPos(x + 0.5, y, z + 0.5)
                let box = mob.getBoundingBox()
                if (!level.noCollision(mob, box) || level.containsAnyLiquid(box)) continue
                used[key] = true
                return true
            }
        }
        return false
    }

    function clearMobs(raid) {
        for (let mob of raid.mobs) {
            if (!mob.isRemoved() && mob.isAlive()) mob.discard()
        }
        raid.mobs = []
    }

    function finish(raid, message) {
        delete raids[raid.team]
        raid.bar.removeAllPlayers()
        clearMobs(raid)
        if (message && !raid.player.isRemoved()) notice(raid.player, message)
    }

    function result(raid, won) {
        raid.phase = 'result'
        raid.age = 0
        clearMobs(raid)
        display(raid, won ? '胜利' : '失败', 0)
        if (!won) return
        // 仅在进入胜利结算时发放一次，队友和陷阱击杀不影响召唤者的奖励。
        raid.player.give(Item.of('jackseconomy:dollar_bill', 10))
        notice(raid.player, '§a防守成功！§6额外获得 10 枚金币。')
    }

    function positionGroup(raid, pending) {
        const rotation = Math.random() * Math.PI * 2
        for (let radius of [64, 32, 16]) {
            for (let side = 0; side < 4; side++) {
                let angle = rotation + side * Math.PI / 2
                let x = Math.floor(raid.x + radius * Math.cos(angle))
                let z = Math.floor(raid.z + radius * Math.sin(angle))
                let used = {}
                if (pending.every(mob => place(raid, mob, x, z, used))) return true
            }
        }
        return false
    }

    function spawnWave(raid) {
        const wave = waves[raid.index]
        const count = wave.husks + wave.skeletons
        const pending = []
        for (let i = 0; i < count; i++) {
            let skeleton = i >= wave.husks
            let mob = (skeleton ? Types.SKELETON : Types.HUSK).create(raid.level)
            if (!mob) return finish(raid, '无法创建敌怪，袭击取消。')
            mob.addTag(raidTag)
            mob.setCustomName(Text.of(skeleton ? '淘金者遗骸' : '淘金者'))
            mob.setCustomNameVisible(true)
            mob.setPersistenceRequired()
            mob.setCanPickUpLoot(false)
            mob.getAttribute(Attributes.FOLLOW_RANGE).setBaseValue(80)
            if (skeleton) {
                mob.setItemSlot(Slot.MAINHAND, Item.of('minecraft:bow'))
                mob.setItemSlot(Slot.HEAD, Item.of('minecraft:leather_helmet'))
                mob.setDropChance(Slot.HEAD, 0)
                mob.setDropChance(Slot.MAINHAND, 0)
            }
            pending.push(mob)
        }
        if (!positionGroup(raid, pending)) return finish(raid, '附近没有足够的落脚点，请到开阔地再试。')
        raid.startHealth = 0
        for (let i = 0; i < pending.length; i++) {
            let mob = pending[i]
            let health = mob.getAttribute(Attributes.MAX_HEALTH)
            let targetHealth = health.getBaseValue() * (i < wave.husks ? 0.5 : 0.2)
            if (!raid.level.addFreshEntity(mob)) return finish(raid, '生成受阻，已取消本场袭击。')
            raid.mobs.push(mob)
            // 以入场前的基础血量计算，在 In Control! 强化后设置，再统计本波血条。
            health.setBaseValue(targetHealth)
            mob.setHealth(mob.getMaxHealth())
            raid.startHealth += mob.getHealth()
            mob.setTarget(raid.player)
        }
        raid.phase = 'combat'
        raid.age = 0
        combatBar(raid)
        syncViewers(raid)
        horn(raid, pending[0])
    }

    NativeEvents.onEvent(Click, event => {
        if (event.isCanceled() || event.getItemStack().id !== itemId) return
        const player = event.getEntity()
        if (player instanceof FakePlayer || player.isSpectator() || !player.isAlive()) return
        event.setCancellationResult(Result.SUCCESS)
        event.setCanceled(true)
        if (!(player instanceof ServerPlayer)) return
        const level = player.serverLevel()
        if (level.getDifficulty() === Difficulty.PEACEFUL) return notice(player, '和平难度下无法开启袭击。')
        // getOrCreateTeamData 的 UUID 和 Entity 重载在 Rhino 中都能匹配玩家。
        // getTeamData 只有 Player 签名，兼容自动解包和保留 Optional 的环境。
        const lookup = Quests.INSTANCE && Quests.INSTANCE.getTeamData(player)
        const data = lookup && typeof lookup.orElse === 'function' ? lookup.orElse(null) : lookup
        if (!data) return notice(player, '队伍数据尚未就绪，请稍后重试。')
        const team = String(data.getTeamId())
        if (raids[team] && raids[team].phase !== 'result') return notice(player, '队伍已有一场袭击正在进行。')
        if (!unlocked(data)) return notice(player, '队伍完成第一章后解锁。')
        if (raids[team]) finish(raids[team], null)
        const raid = {
            player: player, level: level, team: team, index: 0, mobs: [], elapsed: 0,
            x: player.getX(), y: player.getY(), z: player.getZ(),
            bar: new BossBar(Text.of('淘金者袭击'), Color.RED, Overlay.PROGRESS),
            viewers: []
        }
        raids[team] = raid
        prepare(raid)
        syncViewers(raid)
        notice(player, '袭击已开启，第一波将在 ' + prepareTicks / 20 + ' 秒后到达。')
    })

    function update(raid) {
        raid.age += step
        raid.elapsed += step
        if (raid.phase === 'result') {
            if (raid.age >= resultTicks) return finish(raid, null)
            if (raid.age % 10 === 0) syncViewers(raid)
            return
        }
        const p = raid.player
        if (!p.isAlive() || p.isRemoved() || p.isSpectator() || p.serverLevel() !== raid.level) {
            return result(raid, false)
        }
        if (raid.level.getDifficulty() === Difficulty.PEACEFUL) return finish(raid, '和平难度，袭击结束。')
        if (raid.elapsed >= timeout) return finish(raid, '袭击超时，战斗结束。')
        raid.x = p.getX()
        raid.y = p.getY()
        raid.z = p.getZ()
        if (raid.elapsed % 10 === 0) syncViewers(raid)
        if (raid.phase === 'prepare') {
            if (raid.age >= prepareTicks) return spawnWave(raid)
            const seconds = Math.ceil((prepareTicks - raid.age) / 20)
            display(raid, '准备中 ' + seconds + ' 秒', raid.age / prepareTicks)
            return
        }
        if (raid.phase === 'victoryDelay') {
            if (raid.age >= victoryDelay) result(raid, true)
            return
        }
        // 只跟踪本场实体，队友、陷阱击杀同样算数。卸载不能算作击杀。
        for (let i = raid.mobs.length - 1; i >= 0; i--) {
            let mob = raid.mobs[i]
            if (mob.isDeadOrDying()) {
                raid.mobs.splice(i, 1)
                continue
            }
            if (mob.isRemoved() || mob.getLevel() !== raid.level) return finish(raid, '敌怪离开战场，袭击取消。')
            if (raid.age % 100 === 0 || !mob.getTarget()) mob.setTarget(p)
        }
        combatBar(raid)
        if (raid.mobs.length) return
        if (raid.index + 1 === waves.length) {
            raid.phase = 'victoryDelay'
            raid.age = 0
            return
        }
        raid.index++
        prepare(raid)
    }

    // 原版钟只识别灾厄村民，为本场的尸壳和骷髅补上 3 秒发光。
    NativeEvents.onEvent(SoundAt, event => {
        if (event.isCanceled() || event.getLevel().isClientSide()) return
        const sound = event.getSound()
        if (!sound || sound.value() !== Sounds.BELL_BLOCK) return
        const pos = event.getPosition()
        for (let key of Object.keys(raids)) {
            let raid = raids[key]
            if (raid.level !== event.getLevel() || raid.phase !== 'combat') continue
            for (let mob of raid.mobs) {
                if (mob.isAlive() && mob.distanceToSqr(pos) <= 48 * 48) {
                    mob.addEffect(new Effect(Effects.GLOWING, 60, 0, false, false))
                }
            }
        }
    })
    // 尸壳浸水、骷髅陷入细雪时保留原实体，避免转化导致计数丢失。
    NativeEvents.onEvent(Conversion, event => {
        if (event.getEntity().getTags().contains(raidTag)) event.setCanceled(true)
    })
    NativeEvents.onEvent(Tick, event => {
        if (event.getServer().getTickCount() % step !== 0) return
        for (let key of Object.keys(raids)) {
            let raid = raids[key]
            try {
                update(raid)
            } catch (error) {
                console.error('淘金者袭击更新失败：' + error + ' ' + error.stack)
                finish(raid, '袭击异常结束，请查看 KubeJS 日志。')
            }
        }
    })
    NativeEvents.onEvent(Stop, event => {
        for (let key of Object.keys(raids)) finish(raids[key], null)
    })
    // 会话不跨存档恢复，清除异常退出或区块卸载后留下的袭击怪。
    NativeEvents.onEvent(Join, event => {
        if (event.loadedFromDisk() && !event.getLevel().isClientSide() &&
            event.getEntity().getTags().contains(raidTag)) event.setCanceled(true)
    })
})()
