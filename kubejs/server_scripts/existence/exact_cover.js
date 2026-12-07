ServerEvents.recipes(event => {
    const fullMask = 0x1ff
    const fragments = []
    const indexByMask = {}
    const participation = []
    const covers = []
    for (const fragment of global.existenceFragments) {
        indexByMask[fragment.mask] = fragments.length
        fragments.push(fragment)
        participation.push(0)
    }
    if (fragments.length !== 84) throw new Error('Existence requires 84 fragments')

    for (let i = 0; i < fragments.length; i++) {
        for (let j = i + 1; j < fragments.length; j++) {
            let a = fragments[i].mask
            let b = fragments[j].mask
            if (a & b) continue

            let k = indexByMask[fullMask ^ (a | b)]
            if (k === undefined || k <= j) continue

            covers.push([fragments[i], fragments[j], fragments[k]])
            participation[i]++
            participation[j]++
            participation[k]++
        }
    }

    if (covers.length !== 280 || participation.some(count => count !== 10)) {
        throw new Error('Existence requires 280 exact covers and 10 covers per fragment')
    }

    for (const cover of covers) {
        let suffix = cover.map(fragment => fragment.positions).join('_')
        event.recipes.create.mixing(['csd:existence/existence'], cover.map(fragment => 'csd:' + fragment.path))
            .id('csd:existence/exact_cover/' + suffix)
    }
})
