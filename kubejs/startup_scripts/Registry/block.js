//方块注册
StartupEvents.registry('block', event => {
    event.create('csd:golden_moon_core')
        .box(3, 0, 3, 13, 10, 13)
        .notSolid()
        .lightLevel(8 / 15)
})
