;(function registerMeteoriteCompass() {
    if (!Platform.isLoaded('ae2') || !Platform.isLoaded('ohmymeteors')) return

    const compass = 'ae2:meteorite_compass'
    const compassMeteorTag = 'csd:compass_meteor'
    const meteorSize = 3
    const centerDamage = 26
    const launchDelay = 60
    const $MeteorProjectile = Java.loadClass('me.emafire003.dev.ohmymeteors.entities.MeteorProjectileEntity')
    const $MeteorEntities = Java.loadClass('me.emafire003.dev.ohmymeteors.entities.OMMEntities')
    const $MeteorUtils = Java.loadClass('me.emafire003.dev.ohmymeteors.util.MeteorUtils')
    const $OhMyMeteors = Java.loadClass('me.emafire003.dev.ohmymeteors.OhMyMeteors')
    const $IncomingDamage = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent')
    const $DamageTypes = Java.loadClass('net.minecraft.tags.DamageTypeTags')
    const $Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
    const $ClipContext = Java.loadClass('net.minecraft.world.level.ClipContext')
    const $ClipBlock = Java.loadClass('net.minecraft.world.level.ClipContext$Block')
    const $ClipFluid = Java.loadClass('net.minecraft.world.level.ClipContext$Fluid')
    const $CollisionContext = Java.loadClass('net.minecraft.world.phys.shapes.CollisionContext')

    NativeEvents.onEvent($IncomingDamage, event => {
        const source = event.getSource()
        if (!source.is($DamageTypes.IS_EXPLOSION)) return

        const meteor = source.getDirectEntity()
        if (meteor == null || !meteor.getTags().contains(compassMeteorTag)) return

        const settings = $OhMyMeteors.CONFIG.meteorBehaviourSection
        const power = (meteorSize + settings.explosion_power_modifier) * settings.explosion_power_multiplier
        if (power <= 0) return

        // 按原爆炸的中心伤害缩放，保留距离、遮挡和后续护甲减伤。
        const originalCenterDamage = 14 * power + 1
        event.setAmount(Math.min(centerDamage, event.getAmount() * centerDamage / originalCenterDamage))
    })

    function canHitTarget(player, level, target, path) {
        const impact = level.clip(path)
        if (String(impact.getType().name()) !== 'BLOCK' || !impact.getBlockPos().equals(target)) {
            player.displayClientMessage(Text.red('陨石无法从上方砸中这个方块。'), true)
            return false
        }

        if (!$MeteorUtils.canSpawnInModdedRegion(player, target)) {
            player.displayClientMessage(Text.red('这个位置禁止召唤陨石。'), true)
            return false
        }

        return true
    }

    function findCompass(player, hand) {
        const held = player.getItemInHand(hand)
        if (held.id === compass) return held

        const inventory = player.getInventory()
        for (let slot = 0; slot < inventory.getContainerSize(); slot++) {
            const stack = inventory.getItem(slot)
            if (stack.id === compass) return stack
        }

        return null
    }

    BlockEvents.rightClicked(event => {
        const player = event.player
        const stack = event.item
        if (stack.id !== compass || !player || player.isFake() || player.isSpectator()) return
        if (!player.isShiftKeyDown()) return

        const level = player.level
        if (level.isClientSide()) return
        const targetDimension = String(level.getDimension())

        const hit = event.hitResult
        const target = hit.getBlockPos()
        const clicked = hit.getLocation()
        const x = Math.max(target.getX() + 0.001, Math.min(clicked.x(), target.getX() + 0.999))
        const z = Math.max(target.getZ() + 0.001, Math.min(clicked.z(), target.getZ() + 0.999))
        const origin = new $Vec3(x, target.getY() + 48, z)
        const end = new $Vec3(x, target.getY() - 0.01, z)
        const path = new $ClipContext(origin, end, $ClipBlock.COLLIDER, $ClipFluid.NONE, $CollisionContext.empty())
        if (!canHitTarget(player, level, target, path)) return event.cancel()

        const hand = event.hand
        // 倒计时期间锁住罗盘，避免双手或连点重复排队。
        player.getCooldowns().addCooldown(stack.getItem(), launchDelay + 4)
        player.displayClientMessage(Text.gold('陨石正在坠落！'), true)

        event.server.scheduleInTicks(launchDelay, () => {
            if (player.isRemoved() || !player.isAlive() || player.isSpectator()) return
            if (String(player.level.getDimension()) !== targetDimension) return
            if (!level.hasChunkAt(target)) {
                player.displayClientMessage(Text.red('目标区块已卸载，陨石召唤取消。'), true)
                return
            }
            if (!canHitTarget(player, level, target, path)) return

            const cost = findCompass(player, hand)
            if (!cost) {
                player.displayClientMessage(Text.red('找不到陨石罗盘，召唤取消。'), true)
                return
            }

            const meteor = new $MeteorProjectile($MeteorEntities.METEOR_PROJECTILE_ENTITY.get(), level)
            meteor.addTag(compassMeteorTag)
            meteor.setOwner(player)
            meteor.setPos(x, origin.y(), z)
            meteor.setSize(meteorSize)
            meteor.accelerationPower = 0.05
            meteor.setDeltaMovement(new $Vec3(0, -0.75, 0))

            if (level.addFreshEntity(meteor)) {
                cost.shrink(1)
            } else {
                player.displayClientMessage(Text.red('陨石召唤失败。'), true)
            }
        })
        event.cancel()
    })
})()
