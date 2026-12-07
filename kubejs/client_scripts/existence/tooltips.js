const existenceLanguage = {
    en_us: ['Nothing', 'Existence', 'Fragment of Existence', 'Present attributes: %s / %s'],
    zh_cn: ['无', '有', '有之碎片', '存在属性：%s / %s']
}

for (const locale of Object.keys(existenceLanguage)) {
    ClientEvents.lang(locale, event => {
        const names = existenceLanguage[locale]
        event.add('csd', 'item.csd.existence.nothing', names[0])
        event.add('csd', 'item.csd.existence.existence', names[1])
        for (const fragment of global.existenceFragments) {
            event.add('csd', 'item.csd.' + fragment.path.replace('/', '.'), names[2])
        }
        event.add('csd', 'tooltip.csd.existence.attributes', names[3])
    })
}
