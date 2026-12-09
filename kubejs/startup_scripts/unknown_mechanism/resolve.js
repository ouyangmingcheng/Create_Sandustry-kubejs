// Hash the exact SNBT representation (including its "L") with fixed 32-bit arithmetic.
function unknownMechanismState(seedTag) {
    const saltedSeed = 'csd:unknown_mechanism/' + seedTag
    let hash = 0x811c9dc5
    for (let i = 0; i < saltedSeed.length; i++) {
        hash = Math.imul(hash ^ saltedSeed.charCodeAt(i), 0x01000193)
    }
    hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b)
    hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35)
    return (hash ^ (hash >>> 16)) & 3
}

StartupEvents.postInit(() => {
    if (!Platform.isLoaded('create_biotech')) return

    const $Search = Java.loadClass('com.simibubi.create.content.kinetics.deployer.DeployerRecipeSearchEvent')
    const $Deploying = Java.loadClass('com.simibubi.create.content.kinetics.deployer.DeployerApplicationRecipe')
    const $Builder = Java.loadClass('com.simibubi.create.content.kinetics.deployer.ItemApplicationRecipe$Builder')
    const $RecipeHolder = Java.loadClass('net.minecraft.world.item.crafting.RecipeHolder')
    const $ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation')
    const $WorldOptions = Java.loadClass('net.minecraft.world.level.levelgen.WorldOptions')
    const $NbtOps = Java.loadClass('net.minecraft.nbt.NbtOps')
    const $WeakHashMap = Java.loadClass('java.util.WeakHashMap')
    const $Optional = Java.loadClass('java.util.Optional')
    const statesByServer = new $WeakHashMap()
    const cat = 'create_biotech:schrodingers_cat'
    const recipesByInput = {}
    // Build the two possible, private recipe holders for each state once.
    function resolution(input, output, branch) {
        const id = $ResourceLocation.fromNamespaceAndPath('csd', 'unknown_mechanism/resolve_' + input.slice(-1) + '_' + branch)
        const builder = new $Builder(params => new $Deploying(params), id)
        builder.withItemIngredients(Ingredient.of(input), Ingredient.of(cat))
        builder.withSingleItemOutput(Item.of(output))
        builder.toolNotConsumed()
        return $Optional.of(new $RecipeHolder(id, builder.build()))
    }

    global.unknownMechanismStates.forEach((id, index) => {
        recipesByInput[id] = {
            index: index,
            answer: resolution(id, 'csd:answer_mechanism', 'answer'),
            error: resolution(id, 'csd:error_mechanism', 'error')
        }
    })

    NativeEvents.onEvent($Search, event => {
        const inventory = event.getInventory()
        const variants = recipesByInput[String(inventory.getItem(0).id)]
        if (!variants || String(inventory.getItem(1).id) !== cat) return

        const level = event.getBlockEntity().getLevel()
        const server = level && level.getServer()
        if (!server) return

        // Ordinary deploying recipes have priority 50. Sequenced assembly retains priority 100.
        event.addRecipe(() => {
            if (!statesByServer.containsKey(server)) {
                const options = server.getWorldData().worldGenOptions()
                const encoded = $WorldOptions.CODEC.codec().encodeStart($NbtOps.INSTANCE, options).getOrThrow()
                statesByServer.put(server, unknownMechanismState(String(encoded.get('seed').toString())))
            }
            return variants.index === Number(statesByServer.get(server)) ? variants.answer : variants.error
        }, 75)
    })
})
