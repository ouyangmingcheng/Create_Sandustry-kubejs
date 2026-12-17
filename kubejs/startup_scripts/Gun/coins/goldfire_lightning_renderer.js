;(function registerGoldfireLightningRenderer() {
    if (!Platform.isClientEnvironment()) return

    const $Priority = Java.loadClass('net.neoforged.bus.api.EventPriority')
    const $Register = Java.loadClass('net.neoforged.neoforge.client.event.EntityRenderersEvent$RegisterRenderers')
    const $Type = Java.loadClass('net.minecraft.world.entity.EntityType')
    const $Renderer = Java.loadClass('net.minecraft.client.renderer.entity.LightningBoltRenderer')
    const $Translatable = Java.loadClass('net.minecraft.network.chat.contents.TranslatableContents')
    const $Buffers = Java.loadClass('net.minecraft.client.renderer.MultiBufferSource')
    const $Buffer = Java.loadClass('com.mojang.blaze3d.vertex.ByteBufferBuilder')
    const $Render = Java.loadClass('com.mojang.blaze3d.systems.RenderSystem')

    NativeEvents.onEvent($Priority.LOWEST, $Register, event => {
        event.registerEntityRenderer($Type.LIGHTNING_BOLT, context => new JavaAdapter($Renderer, {
            render: function (bolt, yaw, partialTick, pose, buffers, light) {
                const name = bolt.getCustomName()
                const contents = name && name.getContents()
                if (!(contents instanceof $Translatable) || String(contents.getKey()) !== 'entity.csd.goldfire_lightning') {
                    this.super$render(bolt, yaw, partialTick, pose, buffers, light)
                    return
                }

                // 原版闪电着色器在提交顶点时读取 ColorModulator。单独提交，避免染到同帧其他闪电。
                const color = $Render.getShaderColor()
                const r = color[0], g = color[1], b = color[2], a = color[3]
                const storage = new $Buffer(16384)
                try {
                    const gold = $Buffers.immediate(storage)
                    this.super$render(bolt, yaw, partialTick, pose, gold, light)
                    $Render.setShaderColor(1.6, 1.02, 0.14, a)
                    gold.endBatch()
                } finally {
                    $Render.setShaderColor(r, g, b, a)
                    storage.close()
                }
            }
        }, context))
    })
})()
