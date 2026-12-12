ServerEvents.recipes(e =>{
    //钱币堆
    e.remove({output:'jackseconomy:penny_stack'})
    e.remove({output:'jackseconomy:nickel_stack'})
    e.remove({output:'jackseconomy:dime_stack'})
    e.remove({output:'jackseconomy:quarter_stack'})
    e.remove({output:'jackseconomy:dollar_bill_stack'})
    e.remove({output:'jackseconomy:five_dollar_bill_stack'})
    e.remove({output:'jackseconomy:ten_dollar_bill_stack'})
    e.remove({output:'jackseconomy:twenty_dollar_bill_stack'})
    e.remove({output:'jackseconomy:fifty_dollar_bill_stack'})
    e.remove({output:'jackseconomy:hundred_dollar_bill_stack'})
    e.remove({output:'jackseconomy:thousand_dollar_bill_stack'})

    //经典改进
    e.remove({id:'vintageimprovements:curving/diamond'})
    //poopsky
    e.remove({id:'poopsky:mossy_cobblestone_from_compacting'})
    e.remove({id:'poopsky:sand_from_smelting_roundworm_block'})

    //黄铜立方
    e.remove({id:"create_sa:brass_cube_recipe"})

    //e.remove({id:"bakeries:integration/create/mixing/butter_flour_sand"})
})
//工具
ServerEvents.recipes(event => {
    const standardMaterials = [
        'wooden',
        'stone',
        'iron',
        'golden',
        'diamond',
        'brass',
        'experience',
        'spall',
        'zinc',
        'copper'
    ]

    const standardTools = [
        'shovel',
        'pickaxe',
        'axe',
        'sword',
        'hoe'
    ]

    const toolGroups = [
        {
            mods: ['minecraft', 'create_sa', 'laowu', 'poopsky'],
            materials: standardMaterials,
            tools: standardTools
        },
        {
            mods: ['ae2'],
            materials: ['certus_quartz', 'nether_quartz'],
            tools: standardTools,
            recipePath: 'tools/'
        }
    ]

    toolGroups.forEach(group => {
        group.materials.forEach(material => {
            group.tools.forEach(tool => {
                group.mods.forEach(mod => {
                    const name = material + '_' + tool
                    const itemId = mod + ':' + name
                    if (Item.exists(itemId)) {
                        event.remove(group.recipePath && tool !== 'shovel'
                            ? { id: mod + ':' + group.recipePath + name }
                            : { output: itemId })
                    }
                })
            })
        })
    })
})
