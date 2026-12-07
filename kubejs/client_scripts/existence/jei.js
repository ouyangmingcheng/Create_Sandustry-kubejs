RecipeViewerEvents.addEntries('item', event => {
    // JEI normally discovers items through creative tabs.
    for (const fragment of global.existenceFragments) {
        event.add('csd:' + fragment.path)
    }
})
