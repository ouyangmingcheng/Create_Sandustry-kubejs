// 下方名单只限制群系刷怪表。全维度禁刷名单见 kubejs/data/shajingongyi/tags/entity_type/blocked_natural_spawns.json。
const biomeSpawnRestrictions = {
    common: [
        'blaze', 'bogged', 'breeze', 'creeper', 'drowned', 'elder_guardian',
        'endermite', 'evoker', 'ghast', 'giant', 'guardian', 'hoglin',
        'magma_cube', 'piglin', 'piglin_brute', 'pillager', 'ravager', 'shulker',
        'silverfish', 'skeleton', 'stray', 'vex', 'vindicator', 'warden',
        'witch', 'wither', 'wither_skeleton', 'zoglin', 'zombie', 'zombie_villager',
        'zombified_piglin'
    ],
    extraByBiomeTag: {
        'minecraft:is_overworld': ['bat', 'enderman', 'spider'],
        'minecraft:is_nether': ['ender_dragon', 'husk', 'phantom'],
        'minecraft:is_end': ['ender_dragon', 'husk', 'phantom']
    }
}

StartupEvents.postInit(() => {
    if (!Platform.isLoaded('incontrol')) return

    const $PositionCheck = Java.loadClass('net.neoforged.neoforge.event.entity.living.MobSpawnEvent$PositionCheck')
    const $EventPriority = Java.loadClass('net.neoforged.bus.api.EventPriority')
    const $NaturalSpawner = Java.loadClass('net.minecraft.world.level.NaturalSpawner')
    const $BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
    const $Registries = Java.loadClass('net.minecraft.core.registries.Registries')
    const $BuiltinStructures = Java.loadClass('net.minecraft.world.level.levelgen.structure.BuiltinStructures')
    const $ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation')
    const $TagKey = Java.loadClass('net.minecraft.tags.TagKey')
    const $Objects = Java.loadClass('java.util.Objects')

    // 无命名空间的实体 ID 视为 minecraft，可直接填写完整的模组实体 ID。
    const restrictions = Object.entries(biomeSpawnRestrictions.extraByBiomeTag).map(([tag, extra]) => ({
        tag: $TagKey.create($Registries.BIOME, $ResourceLocation.parse(tag)),
        mobs: new Set(biomeSpawnRestrictions.common.concat(extra).map(id => String($ResourceLocation.parse(id))))
    }))

    const marker = 'shajingongyi:restricted_biome_spawn'
    const blockedMobTag = '#shajingongyi:blocked_natural_spawns'
    const rulesPath = 'config/incontrol/spawn.json'
    const stored = JsonIO.readJson(rulesPath)
    const rules = stored == null ? [] : JSON.parse(String(stored))
    if (!Array.isArray(rules)) throw new Error(`${rulesPath} 必须是规则数组`)

    const denyNaturalSpawn = {
        when: 'position',
        spawntype: ['natural', 'chunk_generation'],
        incontrol: false,
        eventspawn: false,
        result: 'deny'
    }
    // 只更新此脚本维护的规则，保留其他规则的顺序。
    const updatedRules = [
        // 按 NeoForge 记录的生成原因拦截首次入世的实体，涵盖跳过位置检查的生成。
        Object.assign({}, denyNaturalSpawn, { when: 'onjoin', firstjoin: true, mob: blockedMobTag }),
        Object.assign({}, denyNaturalSpawn, { scoreboardtags_any: marker })
    ].concat(rules.filter(rule => rule.mob !== blockedMobTag && rule.scoreboardtags_any !== marker))
    if (JSON.stringify(rules) !== JSON.stringify(updatedRules)) JsonIO.write(rulesPath, updatedRules)

    function usesBiomePool(serverLevel, biome, category, pos, biomePool) {
        const structures = serverLevel.structureManager()
        // 1.21.1 的下界要塞有额外的地狱砖判定。其余结构使用生成器的刷怪表。
        if ($NaturalSpawner.isInNetherFortressBounds(pos, serverLevel, category, structures) &&
            structures.registryAccess().registryOrThrow($Registries.STRUCTURE)
                .get($BuiltinStructures.FORTRESS).spawnOverrides().containsKey(category)) return false

        const pool = serverLevel.getChunkSource().getGenerator().getMobsAt(biome, structures, category, pos)
        return $Objects.equals(biomePool, pool)
    }

    NativeEvents.onEvent($EventPriority.HIGH, $PositionCheck, event => {
        const reason = String(event.getSpawnType().name())
        if (reason !== 'NATURAL' && reason !== 'CHUNK_GENERATION') return

        const mob = event.getEntity()
        // KubeJS 的 getType() 返回注册 ID。这里先用它匹配名单，再取 Java EntityType。
        const id = String(mob.getType())
        const pos = mob.blockPosition()
        const level = event.getLevel()
        const biome = level.getBiome(pos)
        // Rhino 可能把 Holder.is(TagKey) 误选成接收资源 ID 的重载。
        if (!restrictions.some(rule => rule.mobs.has(id) && biome.tags().anyMatch(tag => $Objects.equals(tag, rule.tag)))) return

        const type = $BuiltInRegistries.ENTITY_TYPE.get($ResourceLocation.parse(id))
        const category = type.getCategory()
        const biomePool = biome.value().getMobSettings().getMobs(category)
        if (!biomePool.unwrap().stream().anyMatch(entry => String($BuiltInRegistries.ENTITY_TYPE.getKey(entry.type)) === id)) return
        if (reason === 'NATURAL' && !usesBiomePool(level.getLevel(), biome, category, pos, biomePool)) return

        mob.addTag(marker)
    })

    // postInit 晚于 In Control 注册监听器。相同的 LOWEST 优先级下，在它判定后移除临时标签。
    NativeEvents.onEvent($EventPriority.LOWEST, $PositionCheck, event => {
        event.getEntity().removeTag(marker)
    })
})
