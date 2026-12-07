ServerEvents.recipes(event => {
    const stages = [
        {
            id: 'nothing',
            inputs: [['csd:void_mechanism', 1], ['csd:useless_mechanism', 1]],
            output: 'csd:existence/nothing',
            outputCount: 1,
            heat: 'none'
        },
        {
            id: 'singularity',
            inputs: [['csd:existence/existence', 1], ['csd:existence/nothing', 1]],
            output: 'ae2:singularity',
            outputCount: 1,
            heat: 'none'
        }
    ]
    for (const stage of stages) {
        let ingredients = []
        for (const [item, count] of stage.inputs) {
            for (let unit = 0; unit < count; unit++) ingredients.push(item)
        }
        event.recipes.create.compacting([stage.outputCount + 'x ' + stage.output], ingredients)
            .heatRequirement(stage.heat)
            .id('csd:existence/' + stage.id)
    }
})
