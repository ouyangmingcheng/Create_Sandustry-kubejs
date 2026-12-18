// Ascending masks give every fragment a stable order for recipe generation.
global.existenceFragments = []
for (let mask = 1; mask <= 0x1ff; mask++) {
    let positions = ''
    for (let bit = 0; bit < 9; bit++) {
        if (mask & (1 << bit)) positions += bit + 1
    }
    if (positions.length === 3) {
        global.existenceFragments.push({
            mask: mask,
            positions: positions,
            path: 'existence/existence_fragment_' + positions.split('').join('_')
        })
    }
}

StartupEvents.registry('item', event => {
    for (const path of ['existence/nothing', 'existence/existence']) {
        event.create('csd:' + path).texture('csd:item/' + path).maxStackSize(64)
    }

    // Attach tooltip lines directly to the item. Rhino reuses loop-local const bindings here.
    for (const fragment of global.existenceFragments) {
        let item = event.create('csd:' + fragment.path)
            .texture('csd:item/' + fragment.path).maxStackSize(64)
        for (let row = 0; row < 3; row++) {
            let line = Text.empty()
            for (let column = 0; column < 3; column++) {
                let present = fragment.mask & (1 << (row * 3 + column))
                let space = column === 0 ? '' : ' '
                let glyph = Text.literal(space + (present ? '■' : '□'))
                line.append(present ? glyph.withColor(0xF8D986) : glyph.darkGray())
            }
            item.tooltip(line)
        }
    }
})

StartupEvents.registry('creative_mode_tab', event => {
    event.create('csd:existence_fragments')
        .icon(() => 'csd:existence/existence_fragment_1_3_5')
        .content(() => global.existenceFragments.map(fragment => 'csd:' + fragment.path))
        .displayName(Text.translate('itemGroup.csd.existence_fragments'))
})

StartupEvents.modifyCreativeTab('kubejs:tab', event => {
    event.remove(stack => String(stack.id).startsWith('csd:existence/existence_fragment_'))
})

StartupEvents.postInit(() => {
    const BuiltInRegistries = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
    const ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation')

    for (const fragment of global.existenceFragments) {
        let oldPath = 'existence/existence_fragment_' + fragment.positions
        let newId = ResourceLocation.fromNamespaceAndPath('csd', fragment.path)
        BuiltInRegistries.ITEM.addAlias(ResourceLocation.fromNamespaceAndPath('csd', oldPath), newId)
        BuiltInRegistries.ITEM.addAlias(ResourceLocation.fromNamespaceAndPath('kubejs', oldPath), newId)
    }
})
