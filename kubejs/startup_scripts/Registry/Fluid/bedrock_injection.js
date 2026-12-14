;(function registerBedrockInjection() {
    const $ServerLevel = Java.loadClass('net.minecraft.server.level.ServerLevel')
    const $Blocks = Java.loadClass('net.minecraft.world.level.block.Blocks')
    const $RegisterCapabilities = Java.loadClass('net.neoforged.neoforge.capabilities.RegisterCapabilitiesEvent')
    const $FluidCapability = Java.loadClass('net.neoforged.neoforge.capabilities.Capabilities$FluidHandler')
    const $FluidHandler = Java.loadClass('net.neoforged.neoforge.fluids.capability.IFluidHandler')
    const $Registries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
    const $Particles = Java.loadClass('net.minecraft.core.particles.ParticleTypes')
    const $Sounds = Java.loadClass('net.minecraft.sounds.SoundEvents')
    const $Source = Java.loadClass('net.minecraft.sounds.SoundSource')
    const $Place = Java.loadClass('net.neoforged.neoforge.event.level.BlockEvent$EntityPlaceEvent')
    const $Break = Java.loadClass('net.neoforged.neoforge.event.level.BlockEvent$BreakEvent')
    const $Priority = Java.loadClass('net.neoforged.bus.api.EventPriority')
    const burstAt = 1000001 // mB，恰好 1000 桶仍能容纳
    const connectedId = 'csd:connected_bedrock'
    const voidId = 'csd:liquid_void'
    let connected

    // Create 6 的管道先检查方块实体。仅管口对准的基岩需要这个临时方块。
    StartupEvents.registry('block', event => {
        connected = event.create(connectedId)
            .copyPropertiesFrom('minecraft:bedrock')
            .unbreakable()
            .noDrops()
            .noItem()
            .texture('minecraft:block/bedrock')
            .tagBlock(['create:non_movable'])
            .blockEntity(info => {
                info.serverTicking()
                info.tickFrequency(20)
            })
    })

    // 用注册 ID 判断，避开 Rhino 的 BlockState.is 重载和不可用的 Java equals 方法。
    function isBedrock(state) {
        const id = String($Registries.BLOCK.getKey(state.getBlock()))
        return id === 'minecraft:bedrock' || id === connectedId
    }

    // KubeJS 的 ServerLevel 持久数据已按维度隔离。基岩本身没有方块实体。
    function pressureKey(pos) {
        return 'csd:bedrock_void/' + pos.getX() + '/' + pos.getY() + '/' + pos.getZ()
    }

    function isVoid(fluid) {
        return !fluid.isEmpty() && String($Registries.FLUID.getKey(fluid.getFluid())) === voidId
    }

    function active(level, pos) {
        return level instanceof $ServerLevel && level.hasChunkAt(pos) && isBedrock(level.getBlockState(pos))
    }

    function inject(level, pos, fluid, simulate) {
        if (!isVoid(fluid) || !active(level, pos)) return 0
        const data = level.getPersistentData()
        const key = pressureKey(pos)
        const stored = data.getInt(key)
        const accepted = Math.min(fluid.getAmount(), burstAt - stored)
        if (simulate) return accepted
        if (stored + accepted < burstAt) {
            data.putInt(key, stored + accepted)
            return accepted
        }

        // 只破坏目标，余液留在供液端。
        if (!level.removeBlock(pos, false)) return 0
        data.remove(key)
        const x = pos.getX() + 0.5
        const y = pos.getY() + 0.5
        const z = pos.getZ() + 0.5
        // 基岩已移除。特效失败时仍须向供液端返回实际消耗量。
        try {
            level.sendParticles($Particles.EXPLOSION, x, y, z, 1, 0, 0, 0, 0)
            level.sendParticles($Particles.REVERSE_PORTAL, x, y, z, 80, 0.4, 0.4, 0.4, 0.18)
            // 传坐标，避免 null + BlockPos 同时匹配 Entity 和 Player 重载。
            level.playSound(null, x, y, z, $Sounds.GENERIC_EXPLODE.value(), $Source.BLOCKS, 1, 0.7)
        } catch (error) {
            console.warn('基岩破裂特效播放失败 (' + x + ', ' + y + ', ' + z + '): ' + error)
        }
        return accepted
    }

    CreateEvents.spoutHandler(event => {
        const fill = (block, fluid, simulate) => inject(block.getLevel(), block.getPos(), fluid, simulate)
        event.add('csd:bedrock_injection', 'minecraft:bedrock', fill)
        // 启动阶段自定义方块可能尚未入表，按 ID 延迟匹配。
        event.add('csd:connected_bedrock_injection', /^csd:connected_bedrock$/, fill)
    })

    // Jade 的流体进度条从服务端查询同一接口。不可抽回，模拟注入不写入进度。
    NativeEvents.onEvent($RegisterCapabilities, event => {
        event.registerBlock($FluidCapability.BLOCK, (level, position) => {
            const pos = position.immutable()
            return Java.cast($FluidHandler, {
                getTanks: () => 1,
                getTankCapacity: tank => tank === 0 ? burstAt : 0,
                getFluidInTank: tank => {
                    if (tank !== 0 || !active(level, pos)) return Fluid.getEmpty()
                    const stored = level.getPersistentData().getInt(pressureKey(pos))
                    return stored > 0 ? Fluid.of(voidId, stored) : Fluid.getEmpty()
                },
                isFluidValid: (tank, fluid) => tank === 0 && isVoid(fluid),
                fill: (fluid, action) => inject(level, pos, fluid, action.simulate()),
                drain: () => Fluid.getEmpty()
            })
        }, $Blocks.BEDROCK, connected.get())
    })

    // 创造模式拆除或重新放置基岩时，清除旧方块的进度。
    function clearProgress(event, state) {
        if (event.isCanceled() || !isBedrock(state)) return
        const level = event.getLevel()
        if (level instanceof $ServerLevel) level.getPersistentData().remove(pressureKey(event.getPos()))
    }

    NativeEvents.onEvent($Priority.LOWEST, $Break, event => clearProgress(event, event.getState()))
    NativeEvents.onEvent($Priority.LOWEST, $Place, event => clearProgress(event, event.getPlacedBlock()))
})()
