// 仅标记生成时具备远程攻击的混合类型。属性由 config/incontrol/spawn.json 统一处理。
StartupEvents.postInit(() => {
    const $Join = Java.loadClass('net.neoforged.neoforge.event.entity.EntityJoinLevelEvent')
    const $Priority = Java.loadClass('net.neoforged.bus.api.EventPriority')
    const $Mob = Java.loadClass('net.minecraft.world.entity.Mob')
    const $GunItem = Java.loadClass('io.redspace.irons_artifice.item.GunItem')
    const $RangedTask = Java.loadClass('com.github.tartaricacid.touhoulittlemaid.api.task.IRangedAttackTask')
    const $CatClothes = Java.loadClass('cn.laowu.mod.CatClothesData')
    const $Role = Java.loadClass('cn.laowu.mod.CatCombatRole')
    const $Trait = Java.loadClass('com.nobodiiiii.createbiotech.entity.trait.BionicTrait')

    function isRanged(mob) {
        switch (String(mob.type)) {
            case 'minecraft:piglin':
                return mob.getMainHandItem().id === 'minecraft:crossbow'
            case 'minecraft:drowned':
                return mob.getMainHandItem().id === 'minecraft:trident' ||
                    mob.getMainHandItem().getItem() instanceof $GunItem
            case 'minecraft:wither_skeleton':
                return mob.getMainHandItem().id === 'minecraft:bow' ||
                    mob.getMainHandItem().getItem() instanceof $GunItem
            case 'touhou_little_maid:maid':
                return mob.getTask() instanceof $RangedTask
            case 'minecraft:cat':
                return $CatClothes.getOutfit(mob).role() === $Role.RANGED
            case 'create_biotech:slime_bionic': {
                const traits = mob.getBionicTraits()
                return traits.has($Trait.HEAD_PROJECTILE) || traits.has($Trait.GUARDIAN_BEAM) ||
                    traits.has($Trait.SONIC_BOOM) || traits.has($Trait.SPELLCASTING)
            }
            default:
                return false
        }
    }

    // In Control! 在 LOWEST 优先级检查 firstjoin 和实体标签。
    NativeEvents.onEvent($Priority.NORMAL, $Join, event => {
        if (event.getLevel().isClientSide() || event.loadedFromDisk()) return
        const mob = event.getEntity()
        if (!(mob instanceof $Mob) || mob.getTags().contains('incontrol:joined')) return
        if (isRanged(mob)) mob.addTag('csd.ranged_spawn')
    })
})
