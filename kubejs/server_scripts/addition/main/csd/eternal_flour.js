ServerEvents.recipes(event =>{
    //轮回余烬
    D.basin_fermenting(
        [CreateItem.of('csd:eternal_flour',1)],
        [
            '16x csd:smouldering_flame',
            '16x csd:kindled_flame',
            '16x csd:seething_flame',
            '16x csd:fading_flame'
        ]
    ).id("csd:basin_eternal_flour")
    D.bulk_fermenting(
        [CreateItem.of('csd:eternal_flour',1)],
        [
            '16x csd:smouldering_flame',
            '16x csd:kindled_flame',
            '16x csd:seething_flame',
            '16x csd:fading_flame'
        ]
    ).id("csd:bulk_eternal_flour")
    //粉碎烈焰人燃烧室
    C.crushing(
        [
            CreateItem.of('3x csd:smouldering_flame',0.9),
            CreateItem.of('3x csd:kindled_flame',0.7),
            CreateItem.of('csd:seething_flame',0.24),
            CreateItem.of('csd:fading_flame',0.08),
        ],
        'create:blaze_burner'
    ).id("csd:crushing_blaze_burner")
    //微燃->炽燃
    event.smoking('csd:kindled_flame', 'csd:smouldering_flame')
    //炽燃->超燃
    C.haunting('csd:seething_flame', 'csd:kindled_flame')
    //超燃->衰燃
    event.smoking('csd:fading_flame', 'csd:seething_flame')
    //衰燃->微燃
    C.haunting( 'csd:smouldering_flame', 'csd:fading_flame')
    //创造烈焰蛋糕
    event.shapeless(
        'create:creative_blaze_cake', 
        [ 
            'csd:eternal_flour',
            'csd:eternal_flour',
            'csd:eternal_flour',
            'csd:eternal_flour',
            'create:blaze_cake',
            'csd:eternal_flour',
            'csd:eternal_flour',
            'csd:eternal_flour',
            'csd:eternal_flour',
        ]
    ).id("csd:creative_blaze_cake")
})