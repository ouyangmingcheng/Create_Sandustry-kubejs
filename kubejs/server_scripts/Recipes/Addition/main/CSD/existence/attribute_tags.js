ServerEvents.tags('item', event => {
    // Create's attribute filter exposes each item tag as a selectable condition.
    for (let bit = 0; bit < 9; bit++) {
        let tag = 'csd:existence/attribute/' + (bit + 1)
        event.add(tag, 'csd:existence/nothing')
        for (const fragment of global.existenceFragments) {
            if (fragment.mask & (1 << bit)) {
                event.add(tag, 'csd:' + fragment.path)
            }
        }
    }
})
