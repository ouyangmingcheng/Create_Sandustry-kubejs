const $GoldenShitHeadedModel = Java.loadClass('net.minecraft.client.model.HeadedModel')

CuriosJSEvents.registerRenderer(event => {
    const item = Item.getItem('poopsky:golden_shit')
    const state = Block.getBlock('poopsky:golden_shit').defaultBlockState()
    event.register(item, context => {
        const model = context.renderLayerParent.getModel()
        if (!(model instanceof $GoldenShitHeadedModel)) return

        const pose = context.matrixStack
        pose.pushPose()
        try {
            model.getHead().translateAndRotate(pose)
            pose.translate(-0.3, -0.5, 0.3)
            pose.scale(0.6, -0.6, -0.6)
            Client.getBlockRenderer().renderSingleBlock(
                state, pose, context.renderTypeBuffer, context.light, OverlayTexture.NO_OVERLAY
            )
        } finally {
            pose.popPose()
        }
    })
})
