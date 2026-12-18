//配方全局缩写加自动补齐


// priority: 100

/** @typedef {import('@package/dev/latvian/mods/kubejs/recipe').$RecipesKubeEvent} CsdRecipeEvent */

/** @type {CsdRecipeEvent['recipes']['create']} */
let C
/** @type {CsdRecipeEvent['recipes']['createdieselgenerators']} */
let D
/** @type {CsdRecipeEvent['shapeless']} */
let Sl
/** @type {CsdRecipeEvent['shaped']} */
let S
/** @type {CsdRecipeEvent['recipes']['kaleidoscope_cookery']} */
let K
/** @type {CsdRecipeEvent['recipes']['vintageimprovements']} */
let V
/** @type {CsdRecipeEvent['recipes']['createcraftedbeginning']} */
let B

ServerEvents.recipes(event => {
    C = event.recipes.create
    D = event.recipes.createdieselgenerators
    Sl = event.shapeless
    S = event.shaped
    K = event.recipes.kaleidoscope_cookery
    V = event.recipes.vintageimprovements
    B = event.recipes.createcraftedbeginning
})

ServerEvents.afterRecipes(() => {
    C = D = Sl = S = K = V = B = undefined
})
