ItemEvents.modification(event => {
    event.modify('minecraft:leather_boots', item => {
        item.attachCuriosCapability(
            CuriosJSCapabilityBuilder.create()
                .canWalkOnPowderedSnow((slot, stack) => slot.identifier() === 'feet')
        )
    })
})

StartupEvents.postInit(() => {
    if (!Platform.isLoaded('quicksand')) return

    const $PlayerTickPre = Java.loadClass('net.neoforged.neoforge.event.tick.PlayerTickEvent$Pre')
    const $PlayerTickPost = Java.loadClass('net.neoforged.neoforge.event.tick.PlayerTickEvent$Post')
    const $QuicksandBlock = Java.loadClass('plus.dragons.quicksand.common.block.QuicksandBlock')
    const $BlockPos = Java.loadClass('net.minecraft.core.BlockPos')
    const $Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
    const epsilon = 0.0001
    const surfaceDepth = 0.35

    function findQuicksandUnderFootprint(level, bounds, blockY) {
        const maxX = Math.floor(bounds.maxX - epsilon)
        const maxZ = Math.floor(bounds.maxZ - epsilon)
        let pos
        for (let x = Math.floor(bounds.minX + epsilon); x <= maxX; x++) {
            for (let z = Math.floor(bounds.minZ + epsilon); z <= maxZ; z++) {
                pos = $BlockPos.containing(x, blockY, z)
                if (level.getBlockState(pos).getBlock() instanceof $QuicksandBlock) return pos
            }
        }
        return null
    }

    function wearsLeatherBoots(player) {
        if (!player.getEntityCuriosRegistrySlots().containsKey('feet')) return false
        const shoes = player.getAllCurios().get('feet')
        if (shoes == null) return false

        const stacks = shoes.getStacks()
        for (let slot = 0; slot < stacks.getSlots(); slot++) {
            if (stacks.getStackInSlot(slot).id === 'minecraft:leather_boots') return true
        }
        return false
    }

    function supportPlayerOnQuicksand(event) {
        const player = event.getEntity()
        const level = player.getLevel()
        if ((level.isClientSide() && !player.isLocalPlayer()) || player.isSpectator()
            || player.isPassenger() || player.isDescending() || player.getAbilities().flying
            || player.isFallFlying() || player.isInWater() || player.isInLava()) return

        const motion = player.getDeltaMovement()
        const bounds = player.getBoundingBox()
        const blockY = Math.floor(bounds.minY - epsilon)
        const surface = blockY + 1
        const lift = surface - bounds.minY
        if (motion.y > 0 || lift > surfaceDepth || !wearsLeatherBoots(player)) return

        const pos = findQuicksandUnderFootprint(level, bounds, blockY)
        if (pos == null || player.canWalkOnQuicksand()) return
        if (lift > epsilon) {
            if (!level.noCollision(player, bounds.move(0, lift, 0))) return
            const state = level.getBlockState(pos)
            if (player.fallDistance > 0) state.getBlock().fallOn(level, state, pos, player, player.fallDistance)
            player.setPos(player.getX(), surface, player.getZ())
            player.makeStuckInBlock(state, $Vec3.ZERO)
        }

        if (motion.y < 0) player.setDeltaMovement(motion.multiply(1, 0, 1))
        player.setOnGround(true)
        player.resetFallDistance()
    }

    // 两端都托住玩家，保留横向移动和蹲下沉入流沙的操作。
    NativeEvents.onEvent($PlayerTickPre, supportPlayerOnQuicksand)
    NativeEvents.onEvent($PlayerTickPost, supportPlayerOnQuicksand)
})
