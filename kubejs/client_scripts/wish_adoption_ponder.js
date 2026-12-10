;(function () {
    if (!Platform.isLoaded('pondererlib') || !Platform.isLoaded('laowu')) return

    const $WishAdoptionScreenInit = Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Init$Post')
    const $PonderSandboxScope = Java.loadClass('com.nododiiiii.ponderer.runtime.interfaces.sandbox.SandboxScope')
    const $WishAdoptionBoxScreen = Java.loadClass('cn.laowu.mod.client.WishAdoptionBoxScreen')
    const $MinecraftItem = Java.loadClass('net.minecraft.world.item.Item')

    NativeEvents.onEvent($WishAdoptionScreenInit, event => {
        const session = $PonderSandboxScope.activeSession()
        const screen = event.getScreen()
        if (!session || !(screen instanceof $WishAdoptionBoxScreen)) return
        if (!String(session.descriptor().nbt).includes('CsdWishAdoptionLesson:1b')) return

        const menu = screen.getMenu()
        if (menu.offer()) return

        const box = session.level().getBlockEntity(session.targetPos())
        const offer = box?.offer()
        if (!offer) return

        // The client menu normally receives these data slots from the server.
        const conditions = offer.conditions()
        const rewardId = $MinecraftItem.getId(offer.rewardStack().getItem())
        menu.setData(0, offer.maximum() ? 2 : 1)
        menu.setData(1, box.locked() ? 1 : 0)
        menu.setData(2, conditions.size())
        menu.setData(3, rewardId & 0xffff)
        menu.setData(4, rewardId >>> 16)
        for (var index = 0; index < conditions.size(); index++) {
            var condition = conditions.get(index)
            var first = 5 + index * 3
            menu.setData(first, condition.stat().ordinal() + 1)
            menu.setData(first + 1, condition.min())
            menu.setData(first + 2, condition.max())
        }
    })
})()
