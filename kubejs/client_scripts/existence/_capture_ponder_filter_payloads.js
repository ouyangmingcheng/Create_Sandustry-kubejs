
const existenceCaptureItems = {"attrib_single":{"id":"create:attribute_filter","count":1,"components":{"create:attribute_filter_whitelist_mode":"whitelist_conj","create:attribute_filter_matched_attributes":[{"attribute":{"type":"create:in_tag","value":"csd:existence/attribute/1"},"inverted":false}]}},"attrib_all":{"id":"create:attribute_filter","count":1,"components":{"create:attribute_filter_whitelist_mode":"whitelist_conj","create:attribute_filter_matched_attributes":[{"attribute":{"type":"create:in_tag","value":"csd:existence/attribute/1"},"inverted":false},{"attribute":{"type":"create:in_tag","value":"csd:existence/attribute/3"},"inverted":false}]}},"attrib_deny":{"id":"create:attribute_filter","count":1,"components":{"create:attribute_filter_whitelist_mode":"blacklist","create:attribute_filter_matched_attributes":[{"attribute":{"type":"create:in_tag","value":"csd:existence/attribute/1"},"inverted":false},{"attribute":{"type":"create:in_tag","value":"csd:existence/attribute/3"},"inverted":false},{"attribute":{"type":"create:in_tag","value":"csd:existence/attribute/5"},"inverted":false}]}},"attrib_exact":{"id":"create:attribute_filter","count":1,"components":{"create:attribute_filter_whitelist_mode":"whitelist_conj","create:attribute_filter_matched_attributes":[{"attribute":{"type":"create:in_tag","value":"csd:existence/fragments"},"inverted":false},{"attribute":{"type":"create:in_tag","value":"csd:existence/attribute/2"},"inverted":false},{"attribute":{"type":"create:in_tag","value":"csd:existence/attribute/3"},"inverted":false},{"attribute":{"type":"create:in_tag","value":"csd:existence/attribute/4"},"inverted":false}]}},"list_empty":{"id":"create:filter","count":1}}
let existenceCaptureDone = false

ClientEvents.tick(() => {
    if (existenceCaptureDone) return
    const game = Java.loadClass('net.minecraft.client.Minecraft').getInstance()
    if (!game.level) return
    existenceCaptureDone = true
    const ItemStack = Java.loadClass('net.minecraft.world.item.ItemStack')
    const Buf = Java.loadClass('net.minecraft.network.RegistryFriendlyByteBuf')
    const TagParser = Java.loadClass('net.minecraft.nbt.TagParser')
    const Unpooled = Java.loadClass('io.netty.buffer.Unpooled')
    const ByteBufUtil = Java.loadClass('io.netty.buffer.ByteBufUtil')
    const Base64 = Java.loadClass('java.util.Base64')
    const registry = game.level.registryAccess()
    const output = {}
    for (const key of Object.keys(existenceCaptureItems)) {
        const stack = ItemStack.parse(registry, TagParser.parseTag(JSON.stringify(existenceCaptureItems[key]))).orElseThrow()
        const buffer = new Buf(Unpooled.buffer(), registry)
        try {
            ItemStack.STREAM_CODEC.encode(buffer, stack)
            output[key] = String(Base64.getEncoder().encodeToString(ByteBufUtil.getBytes(buffer)))
        } finally {
            buffer.release()
        }
    }
    console.info('EXISTENCE_FILTER_CAPTURE ' + JSON.stringify(output))
})
