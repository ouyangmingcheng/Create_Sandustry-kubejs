// 只接收发送者自己的帧率。档位、冷却、目标和伤害均由服务端决定。
PlayerEvents.loggedIn(event => {
    event.player.getPersistentData().remove('csd_seekdeep_sample')
})

NetworkEvents.dataReceived('csd_seekdeep_fps', event => {
    const player = event.getPlayer()
    const data = player.getPersistentData()
    const sample = data.getCompound('csd_seekdeep_sample')
    const now = player.tickCount
    const elapsed = now - sample.getInt('tick')
    if (sample.contains('tick') && elapsed >= 0 && elapsed < 60) return
    const fps = event.getData().getInt('fps')
    if (fps < 1 || fps > 9999) return
    sample.putInt('tick', now)
    sample.putInt('fps', fps)
    data.put('csd_seekdeep_sample', sample)
    player.sendData('csd_seekdeep_sample', sample)
})
