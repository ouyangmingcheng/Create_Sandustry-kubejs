const unknownMechanismLang = {
    en_us: {
        unknown: 'Unknown Mechanism',
        incomplete: 'Incomplete Unknown Mechanism',
        answer: 'Answer Mechanism',
        error: 'Error Mechanism',
        resolution: 'Use a Deployer holding Schrödinger’s Cat on an Unknown Mechanism. The cat stays in the Deployer.',
        result: 'One hidden state yields an Answer Mechanism in this world. The other three yield a Waste Mechanism.',
        observation: 'A Brass Hand advances the state by one step. The redstone or glowstone dust reports the state before that step.',
        balance: 'Observe the state immediately before the correct one once. Send the other three straight to the cat to aim for equal output.'
    },
    zh_cn: {
        unknown: '未知构件',
        incomplete: '未知的未知构件',
        answer: '答案构件',
        error: '错误构件',
        resolution: '用手持薛定谔的猫的机械手部署未知构件，猫会留在机械手中。',
        result: '本存档只有一种隐藏状态能产出答案构件，另外三种状态产出废物构件。',
        observation: '黄铜手会使状态推进一步。副产的红石或萤石粉描述的是推进前的状态。',
        balance: '只对正确状态的前驱做一次观测，其余三种直接解答，可使两种产物的长期期望产量相等。'
    }
}

for (const locale of Object.keys(unknownMechanismLang)) {
    ClientEvents.lang(locale, event => {
        const labels = unknownMechanismLang[locale]
        for (const id of global.unknownMechanismStates) {
            event.add('csd', 'item.' + id.replace(':', '.'), labels.unknown)
        }
        event.add('csd', 'item.csd.incomplete_unknown_mechanism', labels.incomplete)
        event.add('csd', 'item.csd.answer_mechanism', labels.answer)
        event.add('csd', 'item.csd.error_mechanism', labels.error)
        event.add('csd', 'jei.csd.unknown_mechanism.resolution', labels.resolution)
        event.add('csd', 'jei.csd.unknown_mechanism.result', labels.result)
        event.add('csd', 'jei.csd.unknown_mechanism.observation', labels.observation)
        event.add('csd', 'jei.csd.unknown_mechanism.balance', labels.balance)
    })
}

RecipeViewerEvents.addInformation('item', event => {
    const lines = ['resolution', 'result', 'observation', 'balance']
        .map(key => Text.translate('jei.csd.unknown_mechanism.' + key))
    event.add('#csd:unknown_mechanisms', lines)
    event.add('csd:answer_mechanism', lines)
    event.add('csd:waste_mechanism', lines)
})
