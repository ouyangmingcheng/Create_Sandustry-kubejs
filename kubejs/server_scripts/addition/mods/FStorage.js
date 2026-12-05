ServerEvents.recipes(event =>{

    const C = event.recipes.create
    const D = event.recipes.createdieselgenerators
    const Sl = event.shapeless
    const S = event.shaped
    const K = event.recipes.kaleidoscope_cookery
    const V =event.recipes.vintageimprovements
    // 流体抽屉
    const fluidDrawerRecipes = [
        { slots: 1, pattern: ['AAA', 'ABA', 'AAA'] },
        { slots: 2, pattern: ['ABA', 'AAA', 'ABA'] },
        { slots: 4, pattern: ['BAB', 'AAA', 'BAB'] }
    ]
    fluidDrawerRecipes.forEach(recipe => {
        const slots = recipe.slots
        const id = 'functionalstorage:fluid_' + slots
        event.remove({ id })
        S(slots + 'x ' + id, recipe.pattern, {
            A: '#c:plates/copper',
            B: 'create:fluid_tank'
        }).id(id)
    })

    // 镶框流体抽屉使用对应格数的普通流体抽屉
    for (const slots of [1, 2, 4]) {
        event.replaceInput(
            { id: `functionalstorage:framed_fluid_${slots}` },
            '#c:buckets/empty',
            `functionalstorage:fluid_${slots}`
        )
    }
})
