;(function registerEasyRaidSorcerer() {
    if (!Platform.isLoaded('illagerinvasion')) return

    // Illager Invasion 21.1.6 按波次读取这个共享数组，下标 0 留空。
    // 简单难度的额外波会重复第 3 波，所以把不祥术士放在第 2 波。
    const $RaidWaves = Java.loadClass('fuzs.illagerinvasion.config.RaidWavesConfigHelper')
    const waves = $RaidWaves.SORCERER_RAID_WAVES
    const original = $RaidWaves.getSorcererRaidWaves()[2]

    function syncRaidWaves(event) {
        // 关闭参战配置时模组会清空整个数组，保留这个开关的作用。
        const easy = event.server.getWorldData().getDifficulty().getSerializedName() === 'easy'
        const count = easy && waves[5] > 0 ? 1 : original
        if (waves[2] !== count) waves[2] = count
    }

    ServerEvents.loaded(syncRaidWaves)
    // 兼容游戏内切换难度、重载脚本和模组配置重载。
    ServerEvents.tick(syncRaidWaves)
    ServerEvents.unloaded(() => {
        waves[2] = original
    })
})()
