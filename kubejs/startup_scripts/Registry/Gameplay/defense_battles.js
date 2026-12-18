// priority: 100
// 每种防守战用 global.csdDefense.battles(召唤物ID) 取得自己的队伍表。
// 战斗阶段统一读取血条观众和当前 mobs，不保存实体副本，也不依赖敌怪种类。
;(function registerDefenseBattles() {
    const groups = Object.create(null)
    global.csdDefense = {
        battles: function(id) {
            if (!groups[id]) groups[id] = Object.create(null)
            return groups[id]
        },
        enemiesFor: function(player) {
            const enemies = []
            for (let id of Object.keys(groups)) {
                for (let team of Object.keys(groups[id])) {
                    let battle = groups[id][team]
                    if (battle.phase !== 'combat' || battle.level !== player.serverLevel()) continue
                    if (!battle.bar.getPlayers().contains(player)) continue
                    for (let mob of battle.mobs) enemies.push(mob)
                }
            }
            return enemies
        }
    }
})()
