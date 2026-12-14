;(function connectBedrockPipes() {
    const $Pipes = Java.loadClass('com.simibubi.create.content.fluids.FluidPropagator')
    const $Direction = Java.loadClass('net.minecraft.core.Direction')
    const directions = $Direction.values()
    const connected = 'csd:connected_bedrock'
    const pipeIds = [
        'create:fluid_pipe', 'create:encased_fluid_pipe', 'create:glass_fluid_pipe',
        'create:smart_fluid_pipe', 'create:mechanical_pump', 'create:fluid_valve'
    ]

    // 通过 Create 的公开方法读方向，避免反射访问非公开的管道行为实现。
    function getOutlets(level, pos) {
        const pipe = $Pipes.getPipe(level, pos)
        return pipe == null ? null : $Pipes.getPipeConnections(level.getBlockState(pos), pipe)
    }

    // 等放置成功、管道确定方向后再接入，避免影响侧面路过的管道或加载其他区块。
    function connect(level, pos) {
        if (!level.hasChunkAt(pos)) return
        const outlets = getOutlets(level, pos)
        if (outlets == null) return
        for (let dir of outlets.toArray()) {
            let target = pos.relative(dir)
            if (!level.hasChunkAt(target)) continue
            let block = level.getBlock(target)
            if (block.id === 'minecraft:bedrock') block.set(connected)
        }
    }

    for (let id of pipeIds) {
        BlockEvents.placed(id, event => {
            const level = event.getLevel()
            const pos = event.getBlock().getPos().immutable()
            event.getServer().scheduleInTicks(1, () => connect(level, pos))
        })
    }

    // 每秒只检查已接入基岩的六面。断管后恢复原版方块，进度仍保存在原坐标。
    BlockEvents.blockEntityTick(connected, event => {
        const level = event.getLevel()
        const block = event.getBlock()
        const pos = block.getPos()
        for (let dir of directions) {
            let other = pos.relative(dir)
            if (!level.hasChunkAt(other)) return
            let outlets = getOutlets(level, other)
            if (outlets != null && outlets.contains(dir.getOpposite())) return
        }
        if (block.id === connected) block.set('minecraft:bedrock')
    })
})()
