;(function registerBrassCompass() {
    const id = 'csd:brass_compass'
    const $MeteoriteCompassItem = Java.loadClass('appeng.items.misc.MeteoriteCompassItem')
    const $ItemProperties = Java.loadClass('net.minecraft.world.item.Item$Properties')

    StartupEvents.registry('item', event => {
        event.createCustom(id, () => new $MeteoriteCompassItem(new $ItemProperties()))
    })

    if (!Platform.isClientEnvironment()) return

    const $ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation')
    const $ModelResourceLocation = Java.loadClass('net.minecraft.client.resources.model.ModelResourceLocation')
    const $RegisterAdditionalModels = Java.loadClass('net.neoforged.neoforge.client.event.ModelEvent$RegisterAdditional')
    const $ModifyBakingResult = Java.loadClass('net.neoforged.neoforge.client.event.ModelEvent$ModifyBakingResult')
    const $MeteoriteCompassBakedModel = Java.loadClass('appeng.client.render.model.MeteoriteCompassBakedModel')

    const itemModel = $ModelResourceLocation.inventory($ResourceLocation.parse(id))
    const pointerModel = $ModelResourceLocation.standalone($ResourceLocation.parse('csd:item/meteorite_compass_pointer'))

    NativeEvents.onEvent($RegisterAdditionalModels, event => {
        event.register(pointerModel)
    })

    NativeEvents.onEvent($ModifyBakingResult, event => {
        const models = event.getModels()
        const base = models.get(itemModel)
        const pointer = models.get(pointerModel)
        if (base == null || pointer == null) {
            console.error('黄铜罗盘缺少底座或指针模型。')
            return
        }

        models.put(itemModel, new $MeteoriteCompassBakedModel(base, pointer))
    })
})()
