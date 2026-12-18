ServerEvents.recipes(event =>{



    //沙子磨砂配方
    C.sandpaper_polishing(
        
        CreateItem.of('minecraft:gold_nugget',0.20)
        ,
         'minecraft:sand'
        
    )
   //沙团->沙子
   Sl(
    'minecraft:sand',
    [
        '4x createsandustry:sand_ball'
    ]
   )
    
    
    event.remove({output:'minecraft:sandstone'})
    //硬化沙子
    event.remove({output:'minecraft:suspicious_sand'})
    
    Sl(
        'createsandustry:hardened_sand',
        [
            'minecraft:sand',
            'minecraft:sand'
        ]
    )
    //砂纸
    Sl(
        'create:sand_paper[damage=7]',
        [
            'createsandustry:hardened_sand',
            'createsandustry:hardened_sand'
        ]
    )
    //铁砂纸
    Sl(
        'csd:iron_sandpaper',
        [
            'create:sand_paper',
            'create:iron_sheet'
        ]
    )
    //砂纸->纸
    C.splashing(
        [
            CreateItem.of('minecraft:paper',1),
            CreateItem.of('minecraft:gold_nugget',0.1)
        ],
        'create:sand_paper'
    )
    C.splashing(
        [
            CreateItem.of('minecraft:paper',1),
            CreateItem.of('minecraft:gold_nugget',0.35)
        ],
        'create:red_sand_paper'
    )

    //湿沙子砂带磨床
    V.polishing(
        CreateItem.of('2x minecraft:gold_nugget',0.6),
        'createsandustry:wet_sand',
        20,
        1
    )
    //沙团砂带磨床
    V.polishing(
        CreateItem.of('minecraft:gold_nugget',0.3),
        'createsandustry:sand_ball'
    )
    //砂岩
    Sl(
        'minecraft:sandstone',
        [
            'minecraft:sand',
            'minecraft:sand',
            'minecraft:sand',
            'minecraft:sand',
            'minecraft:sand',
            'minecraft:sand',
            'minecraft:sand',
            'minecraft:sand',
            'minecraft:sand'
        ]
    )
    //砂纸磨砂纸
    C.sandpaper_polishing(
        
        CreateItem.of('4x minecraft:gold_nugget',0.2)
        ,
         'create:sand_paper'
    )

    //振动台湿沙子
    V.vibrating(
        [
            CreateItem.of('minecraft:gold_nugget',0.6),
            CreateItem.of('createsandustry:residue',0.8)
        ],
        'createsandustry:wet_sand'

    )
    //刀切砂岩
    K.chopping_board(
        [
            '2x minecraft:gold_nugget',
            '6x minecraft:sand'
        ],
        'minecraft:sandstone',
        'kaleidoscope_cookery:sandstone',
        4

    )
    //竹匾沙子
    K.bamboo_tray(
        'minecraft:sand',
        'createsandustry:wet_sand',
        'drying',
        800
    )
    K.bamboo_tray(
        'createsandustry:wet_sand',
        'minecraft:sand',
        'wetting',
        400
    )
    //海沙子面
    K.stockpot(
        'csd:sea_sand_noodles',
        [
            'kaleidoscope_cookery:raw_noodles',
            'kaleidoscope_cookery:raw_noodles',
            '#c:eggs',
            'kaleidoscope_cookery:lettuce'
        ],
        'csd:quicksand_soup_base'
    )
    K.flex_stockpot(
                'csd:sea_sand_noodles',
        [
            'kaleidoscope_cookery:raw_noodles',
            '#c:eggs',
            'kaleidoscope_cookery:lettuce'
        ],
        'csd:quicksand_soup_base'
    )
    //流沙

    C.filling(
        'quicksand:quicksand_bucket',
        ['minecraft:bucket', Fluid.of('csd:quicksand', 1000)]
    )

    C.emptying(
        [Fluid.of('csd:quicksand', 1000), 'minecraft:bucket'],
        'quicksand:quicksand_bucket'
    )
    //筛振活沙
    V.centrifugation(
        [
            'createsandustry:sand_ball',
             CreateItem.of('createsandustry:sand_soul',0.8)
        ],
        'createsandustry:living_sand',
        1000,
        128
    )
    //活沙配方
    Sl(
        'createsandustry:living_sand', 
        [
            'createsandustry:soul_residue',
            'createsandustry:soul_residue',
            'createsandustry:soul_residue',
            'createsandustry:soul_residue',
            'minecraft:suspicious_sand',
            'createsandustry:soul_residue',
            'createsandustry:soul_residue',
            'createsandustry:soul_residue',
            'createsandustry:soul_residue'
        ]).id("createsandustry:living_sand")
    //可疑的沙子的配方
    Sl(
        'minecraft:suspicious_sand',
        [
            'create_aquatic_ambitions:suspicious_rock',
            'create_aquatic_ambitions:suspicious_rock',
            'create_aquatic_ambitions:suspicious_rock',
            'create_aquatic_ambitions:suspicious_rock',
            'minecraft:sand',
            'create_aquatic_ambitions:suspicious_rock',
            'create_aquatic_ambitions:suspicious_rock',
            'create_aquatic_ambitions:suspicious_rock',
            'create_aquatic_ambitions:suspicious_rock'
        ]).id("createsandustry:suspicious_sand")
    //沙包
    K.steamer(
        'csd:sand_baozi',
        'createsandustry:sand_ball'
    )
    //石化沙子->安山岩
    Sl(
        'minecraft:andesite',
        [
            'createsandustry:petrified_sand',
            'createsandustry:petrified_sand',
            'createsandustry:petrified_sand',
            'createsandustry:petrified_sand'
        ]
    )
    //砂纸->砂带
    event.remove('vintageimprovements:craft/grinder_belt')
    S(
        'vintageimprovements:grinder_belt',
        [
            'AAA',
            'A A',
            'AAA'
        ],
        {
            A: 'create:sand_paper[unbreakable={}]'
        }
    )
    //残渣+灰烬+富钙粉=生玻璃料,烧玻璃
    Sl(
        '2x csd:glass_batch',
        [
            'create_aquatic_ambitions:calcium_rich_powder',
            '#c:ash',
            'createsandustry:residue',
            'createsandustry:residue',
            'createsandustry:residue',
            'createsandustry:residue'
        ]
    )
    .id("csd:glass_batch")
    event.remove({id:'minecraft:glass'})
    event.smelting(
        'minecraft:glass',
        'csd:glass_batch',
        1,
        40
    )
    .id("csd:glass")
    //湿沙子+烈性沙子=雷霆沙子
    B.chilled_mixing(
        ['createsandustry:thunder_sand'],
        [
            'createsandustry:wet_sand',
            'createsandustry:volatile_sand'
        ]
    ).id("csd:mixing_thunder_sand")
    //烈焰人燃烧室
    V.pressurizing(
        CreateItem.of('create:blaze_burner',1),
        [
            'minecraft:campfire',
            'minecraft:soul_campfire'
        ]
    )
        .secondaryFluidInput(Fluid.of('create_biotech:teleportation',250))
        .id("csd:blaze_burner")
    
  
})


