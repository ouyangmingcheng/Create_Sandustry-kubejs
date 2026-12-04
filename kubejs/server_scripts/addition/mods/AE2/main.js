ServerEvents.recipes(event =>{

    const C = event.recipes.create
    const D = event.recipes.createdieselgenerators
    const Sl = event.shapeless
    const S = event.shaped
    const K = event.recipes.kaleidoscope_cookery
    const V =event.recipes.vintageimprovements
    const B = event.recipes.createcraftedbeginning

    //紫晶芯片
    C.mechanical_crafting(
        'csd:amethyst_integrated_circuit',
        [
            ' BAB ',
            'DEEED',
            'BDBDB'
        ],
        {
            A: 'createcraftedbeginning:amethyst_crystal_sheet',
            B: 'createaddition:capacitor',
            D: 'create:electron_tube',
            E: 'ae2:printed_silicon'
        }
    )
})