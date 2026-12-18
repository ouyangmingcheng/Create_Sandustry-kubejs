// requires: create_biotech

const MagmaCowCollections = Java.loadClass('java.util.Collections')

BionicTraitEvents.definitions(event => {
    event.register('csd:magma_cow_milking', {
        schema_version: 1,
        display: {
            name: { translate: 'trait.csd.magma_cow_milking' },
            description: { translate: 'trait.csd.magma_cow_milking.description' }
        },
        scopes: ['whole_body'],
        value_kind: 'ability',
        inheritance: { type: 'presence' },
        automatic_detection: false,
        values: { 'minecraft:magma_cube': true }
    })
})

BionicGameplayEvents.produce('create_biotech:milkable/milk', event => {
    if (String(event.getPhase()) !== 'before') return

    const assembly = event.getAssembly()
    if (assembly == null) return

    const sources = assembly.sources()
    const limbs = assembly.effectiveLimbs().iterator()
    while (limbs.hasNext()) {
        const limb = limbs.next()
        if (String(limb.type().name()) !== 'NECK') continue

        const head = sources.get(limb.childSource())
        const body = sources.get(limb.parentSource())
        if (String(head.profile().entityTypeId()) === 'minecraft:magma_cube' &&
            String(body.profile().entityTypeId()) === 'minecraft:cow') {
            event.setOutputs(MagmaCowCollections.singletonList(Item.of('minecraft:lava_bucket')))
            return
        }
    }
})
