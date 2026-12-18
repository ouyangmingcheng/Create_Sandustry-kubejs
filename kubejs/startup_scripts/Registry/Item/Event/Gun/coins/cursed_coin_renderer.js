;(function registerCoinRenderer() {
    if (!Platform.isClientEnvironment()) return

    const $Priority = Java.loadClass('net.neoforged.bus.api.EventPriority')
    const $Register = Java.loadClass('net.neoforged.neoforge.client.event.EntityRenderersEvent$RegisterRenderers')
    const $Entities = Java.loadClass('io.redspace.irons_artifice.registry.IronsArtificeEntities')
    const $Items = Java.loadClass('io.redspace.irons_artifice.registry.IronsArtificeItems')
    const $CoinRenderer = Java.loadClass('io.redspace.irons_artifice.client.entity.SoulfireCoinRenderer')
    const $Location = Java.loadClass('net.minecraft.resources.ResourceLocation')
    const $Translatable = Java.loadClass('net.minecraft.network.chat.contents.TranslatableContents')

    // 原渲染器为每枚硬币临时创建魂火硬币物品栈，查询模型时没有传入实体。
    // 只在绘制对应实体时启用模型条件，物品栏和普通魂火硬币仍使用默认模型。
    let airKey = ''
    NativeEvents.onEvent($Priority.LOWEST, $Register, event => {
        const $ItemProperties = Java.loadClass('net.minecraft.client.renderer.item.ItemProperties')
        // 显式选择 ItemPropertyFunction，避免与 ClampedItemPropertyFunction 重载冲突。
        const keys = []
        function addModel(predicate, key) {
            keys.push(key)
            $ItemProperties['register(net.minecraft.world.item.Item,net.minecraft.resources.ResourceLocation,net.minecraft.client.renderer.item.ItemPropertyFunction)'](
                $Items.SOULFIRE_COIN.get(), $Location.parse(predicate),
                (stack, level, entity, seed) => airKey === key ? 1 : 0
            )
        }
        addModel('csd:airborne_cursed_coin', 'item.csd.cursed_coin.air')
        addModel('csd:airborne_blaze_coin', 'item.csd.blaze_coin_modifier.air')
        addModel('csd:airborne_thunderfire_coin', 'item.csd.thunderfire_coin_modifier.air')
        addModel('csd:airborne_goldfire_coin', 'item.csd.goldfire_coin_modifier.air')

        event.registerEntityRenderer($Entities.SOUL.get(), context => {
            return new JavaAdapter($CoinRenderer, {
                // 原版对准带自定义名称的实体时仍会显示名牌。
                shouldShowName: function (coin) {
                    return keys.indexOf(airKey) < 0 && this.super$shouldShowName(coin)
                },
                render: function (coin, yaw, partialTick, pose, buffers, light) {
                    // 实体标签只在服务端可用。比较同步的翻译键，不依赖客户端语言。
                    const name = coin.getCustomName()
                    const contents = name && name.getContents()
                    const previous = airKey
                    airKey = contents instanceof $Translatable ? String(contents.getKey()) : ''
                    try {
                        this.super$render(coin, yaw, partialTick, pose, buffers, light)
                    } finally {
                        airKey = previous
                    }
                }
            }, context)
        })
    })
})()
