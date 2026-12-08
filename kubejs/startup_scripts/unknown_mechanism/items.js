global.unknownMechanismStates = ['a', 'b', 'c', 'd'].map(state => 'csd:unknown_mechanism_' + state)

StartupEvents.registry('item', event => {
    for (const id of global.unknownMechanismStates) {
        event.create(id).texture('csd:item/unknown_mechanism')
            .tag('csd:unknown_mechanisms')
    }

    event.create('csd:incomplete_unknown_mechanism', 'create:sequenced_assembly')
        .texture('csd:item/incomplete_unknown_mechanism')
    event.create('csd:answer_mechanism')
        .texture('csd:item/answer_mechanism')
    event.create('csd:error_mechanism')
        .texture('csd:item/error_mechanism')
})
