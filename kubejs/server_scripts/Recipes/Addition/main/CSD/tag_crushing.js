//有无物品标签

ServerEvents.tags('item', event => {
  global.existenceFragments.forEach(fragment => {
    event.add('csd:existence/fragments', 'csd:' + fragment.path)
  })
})

ServerEvents.recipes(event => {
  event.custom({
    type: 'createsandustry:tag_crushing',
    ingredients: [{ item: 'csd:existence/nothing' }],
    processing_time: 100,
    result: { tag: 'csd:existence/fragments', count: 1 }
  }).id('csd:existence/random_fragment')
})