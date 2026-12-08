const existenceLanguage = {
    en_us: ['Nothing', 'Existence', 'Fragment of Existence', 'Present attributes: %s / %s', 'Fragments of Existence'],
    zh_cn: ['无', '有', '有之碎片', '存在属性：%s / %s', '有之碎片']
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
        event.add('csd', 'itemGroup.csd.existence_fragments', names[4])
    })
}
