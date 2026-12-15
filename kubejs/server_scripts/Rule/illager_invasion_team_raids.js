// 沙金工艺 1.21.1。只调整已锁定的袭击，不写灾厄侵扰的全局波次表。
;(function registerTeamRaids() {
    if (!Platform.isLoaded('ftbteams') || !Platform.isLoaded('illagerinvasion')) return

    const $StatAward = Java.loadClass('net.neoforged.neoforge.event.StatAwardEvent')
    const $Teams = Java.loadClass('dev.ftb.mods.ftbteams.api.TeamStagesHelper')
    const $Tag = Java.loadClass('net.minecraft.nbt.CompoundTag')
    const $Occupancy = Java.loadClass('net.minecraft.world.entity.ai.village.poi.PoiManager$Occupancy')
    const $BlockPos = Java.loadClass('net.minecraft.core.BlockPos')
    const $Waves = Java.loadClass('fuzs.illagerinvasion.config.RaidWavesConfigHelper')
    const key = 'sandustry_team_raids'
    const stages = ['序章', '第一章', '第二章', '第三章', '第四章', '第五章']
    const unlock = {
        'illagerinvasion:basher': 1, 'illagerinvasion:provoker': 1, 'illagerinvasion:marauder': 1,
        'illagerinvasion:alchemist': 2, 'illagerinvasion:archivist': 3
    }
    const evoker = 'minecraft:evoker'
    const illusioner = 'minecraft:illusioner'
    const sorcerer = 'illagerinvasion:sorcerer'
    const necromancer = 'illagerinvasion:necromancer'
    const inquisitor = 'illagerinvasion:inquisitor'

    function teamTier(player) {
        for (let i = stages.length - 1; i >= 0; --i) {
            if ($Teams.hasTeamStage(player, stages[i])) return Math.min(i + 1, 4)
        }
        return 0
    }

    // 和 Raids.createOrExtendRaid 一样，以袭击之兆记录的位置计算村庄中心。
    // 玩家可以在倒计时期间离开村庄，因此不能用玩家当前位置或最近玩家。
    function findRaid(level, origin) {
        const points = level.getPoiManager().getInRange(
            holder => holder.isTag('minecraft:village'), origin, 64, $Occupancy.IS_OCCUPIED
        ).toList().toArray()
        if (points.length === 0) return level.getRaidAt(origin)
        let x = 0, y = 0, z = 0
        for (let point of points) {
            let pos = point.getPos()
            x += pos.getX()
            y += pos.getY()
            z += pos.getZ()
        }
        const scale = 1 / points.length
        return level.getRaidAt($BlockPos.containing(x * scale, y * scale, z * scale))
    }

    // 此统计在袭击已登记、玩家的 raidOmenPosition 尚未清空时触发。
    NativeEvents.onEvent($StatAward, event => {
        if (String(event.getStat().getValue()) !== 'minecraft:raid_trigger' || event.getValue() <= 0) return
        const player = event.getEntity()
        const origin = player.getRaidOmenPosition()
        if (origin == null) return
        const level = player.serverLevel()
        const raid = findRaid(level, origin)
        if (raid == null || raid.hasFirstWaveSpawned() || raid.isOver() || raid.isStopped()) return

        const data = level.getPersistentData()
        const active = data.getCompound(key)
        const id = String(raid.getId())
        if (active.contains(id)) return
        const state = new $Tag()
        state.putInt('tier', teamTier(player))
        state.putInt('groups', raid.save(new $Tag()).getInt('NumGroups'))
        state.putInt('wave', 0)
        active.put(id, state)
        data.put(key, active)
    })

    function targets(tier, groups, wave, last) {
        const wanted = {}
        for (let id in unlock) {
            if (tier < unlock[id]) wanted[id] = 0
        }
        // 额外波复用最后一波的模组基础人数，但只有真正的末波出两只唤魔者。
        const index = Math.min(groups, wave)
        const elite = tier >= 4
        const judges = $Waves.INQUISITOR_RAID_WAVES[index]
        const necros = $Waves.NECROMANCER_RAID_WAVES[index]
        wanted[inquisitor] = elite && judges > 0 ? judges + 1 : 0
        let count = groups === 3 && last ? Math.max(1, necros) : necros
        wanted[necromancer] = tier < 3 ? 0 : elite && count > 0 ? count + 1 : count
        wanted[evoker] = !elite ? 0 : last ? 2 : wave >= 4 ? 1 : 0
        return wanted
    }

    function adjustWave(level, raid, state, wave) {
        const groups = state.getInt('groups')
        const last = wave === groups + (raid.getRaidOmenLevel() > 1 ? 1 : 0)
        const wanted = targets(state.getInt('tier'), groups, wave, last)
        const members = {}
        let spawn = null
        for (let mob of raid.getAllRaiders().toArray()) {
            if (mob.getWave() !== wave || !mob.isAlive() || mob.isRemoved()) continue
            let id = String(mob.getType())
            if (!members[id]) members[id] = []
            // 先保留骑乘的唤魔者，骑手和步兵合计达到目标数量。
            if (mob.getVehicle() != null) members[id].unshift(mob)
            else {
                members[id].push(mob)
                // 原版 joinRaid 会把传入坐标的 Y 加一。
                if (spawn == null) spawn = mob.blockPosition().below()
            }
        }
        if (spawn == null) return

        if (wave === 3 && !members[illusioner]) wanted[illusioner] = 1
        if (wave === (groups === 3 ? 2 : 5) && !members[sorcerer]) wanted[sorcerer] = 1

        function add(id) {
            let mob = level.createEntity(id)
            if (mob == null) throw new Error('无法创建袭击成员 ' + id)
            raid.joinRaid(wave, mob, spawn, false)
            return mob
        }

        for (let id in wanted) {
            let list = members[id] || []
            for (let i = wanted[id]; i < list.length; ++i) {
                let mob = list[i]
                let mount = mob.getVehicle()
                if (mob.isPatrolLeader()) raid.removeLeader(wave)
                if (mount != null) mob.stopRiding()
                raid.removeFromRaid(mob, true)
                mob.discard()
                if (id === evoker && mount != null && String(mount.getType()) === 'minecraft:ravager') {
                    add('minecraft:vindicator').startRiding(mount, true)
                }
            }
            for (let i = list.length; i < wanted[id]; ++i) add(id)
        }
        raid.updateBossbar()
    }

    // 维度持久数据按袭击 ID 隔离。每波只在生成完成后处理一次，不会复活被击杀的怪。
    LevelEvents.tick(event => {
        const level = event.level
        const data = level.getPersistentData()
        if (!data.contains(key)) return
        const active = data.getCompound(key)
        for (let id of active.getAllKeys().toArray()) {
            let raid = level.getRaids().get(Number(id))
            if (raid == null || raid.isStopped() || raid.isOver()) {
                active.remove(id)
                continue
            }
            let state = active.getCompound(id)
            let wave = raid.getGroupsSpawned()
            if (!raid.isActive() || wave <= state.getInt('wave')) continue
            state.putInt('wave', wave)
            adjustWave(level, raid, state, wave)
        }
        if (active.isEmpty()) data.remove(key)
    })
})()
