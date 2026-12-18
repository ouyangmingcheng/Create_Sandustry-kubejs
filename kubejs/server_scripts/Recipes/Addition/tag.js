//物品
ServerEvents.tags('item', event => {
    event.add('curios:feet', 'minecraft:leather_boots')
    event.add('curios:head', 'poopsky:golden_shit')
    event.add('curios:charm', 'poopsky:golden_poop')
    event.add('curios:charm', 'illagerinvasion:horn_of_sight')
    event.add('create:upright_on_belt', 'quicksand:quicksand_bucket')
    event.add('kaleidoscope_cookery:kitchen_shovel', 'csd:golden_kitchen_shovel')
    event.add('kaleidoscope_cookery:kitchen_shovels', 'csd:golden_kitchen_shovel')
    event.add('minecraft:shovels', 'csd:golden_kitchen_shovel')
    //金蛋的鸡蛋标签
    event.add('c:foods/eggs', 'csd:golden_egg')
    //毒马铃薯土豆作物标签
    event.add('c:crops/potato', 'minecraft:poisonous_potato')
    //烈焰煤标签
    event.add('c:hot_spices', 'csd:burning_coal')
    event.add('waystones:warp_modifiers', 'csd:burning_coal')
    event.add('create:upright_on_belt', 'csd:burning_coal')
})
//流体
ServerEvents.tags('fluid', event => {
    //辣椒油的燃料标签
    event.add('c:plantoil', 'kaleidoscope_grilling:canola_oil')
    event.add('c:plantoil', 'kaleidoscope_grilling:flowing_canola_oil')
    event.add('c:plantoil', 'kaleidoscope_grilling:secret_chili_oil')
    event.add('c:plantoil', 'kaleidoscope_grilling:flowing_secret_chili_oil')
    
})
