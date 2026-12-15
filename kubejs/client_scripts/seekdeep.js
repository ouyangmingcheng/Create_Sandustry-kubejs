;(function seekDeepClient() {
    const $Minecraft = Java.loadClass('net.minecraft.client.Minecraft')
    const $Screen = Java.loadClass('net.minecraft.client.gui.screens.Screen')
    const $Tooltip = Java.loadClass('net.neoforged.neoforge.event.entity.player.ItemTooltipEvent')
    const $Translatable = Java.loadClass('net.minecraft.network.chat.contents.TranslatableContents')
    const $Render = Java.loadClass('net.neoforged.neoforge.client.event.RenderLevelStageEvent')
    const $Stage = Java.loadClass('net.neoforged.neoforge.client.event.RenderLevelStageEvent$Stage')
    const $Axis = Java.loadClass('com.mojang.math.Axis')
    const $Types = Java.loadClass('net.minecraft.world.entity.EntityType')
    const $Particles = Java.loadClass('net.minecraft.core.particles.ParticleTypes')
    const $Tag = Java.loadClass('net.minecraft.nbt.CompoundTag')
    const key = 'item.csd.seekdeep.'
    const types = { c: $Types.COD, s: $Types.SALMON, t: $Types.TROPICAL_FISH, p: $Types.PUFFERFISH, w: $Types.SALMON }
    const tau = 2 * Math.PI
    const fish = []
    let level = null
    let clock = 0
    let total = 0
    let samples = 0
    let fps = 0
    let received = 0

    ClientEvents.loggedOut(() => {
        fish.length = 0
        level = null
        clock = total = samples = fps = received = 0
    })

    // 只显示服务端确认的五秒均值。未采满、断联或回包过期时显示第一档。
    NetworkEvents.dataReceived('csd_seekdeep_sample', event => {
        fps = event.getData().getInt('fps')
        received = clock
    })
    NativeEvents.onEvent($Tooltip, event => {
        if (event.getItemStack().id !== 'csd:seekdeep') return
        const lines = event.getToolTip()
        let at = Math.min(1, lines.size())
        for (let i = 0; i < lines.size(); i++) {
            let content = lines.get(i).getContents()
            if (content instanceof $Translatable && String(content.getKey()) === 'irons_artifice.tooltip.when_used_as_modifier') {
                at = i + 1
                break
            }
        }
        const tiers = global.seekDeepTiers
        let rank = 0
        while (rank + 1 < tiers.length && fps >= tiers[rank + 1].fps) rank++
        const tier = tiers[rank]
        lines.add(at++, Text.translate(key + 'rank.' + rank, fps ? String(fps) : '…'))
        lines.add(at++, Text.translate(key + 'stats', String(tier.bonus), String(tier.fish.length), String(tier.cooldown / 20)))
        if (!$Screen.hasShiftDown()) {
            lines.add(at, Text.translate(key + 'hint'))
            return
        }
        for (const line of ['compute', 'school', 'whale']) {
            lines.add(at++, Text.translate(key + line))
        }
    })

    function splash(x, y, z, count, radius) {
        for (let i = 0; i < count; i++) {
            let angle = tau * i / count
            let dx = Math.cos(angle)
            let dz = Math.sin(angle)
            level.addParticle($Particles.SPLASH, x + radius * dx, y + 0.1, z + radius * dz,
                dx * 0.12, 0.15 + Math.random() * 0.18, dz * 0.12)
        }
    }

    // 仅构造渲染器所需的实体，不加入世界、不执行实体 tick，也不占用可选中的碰撞箱。
    function spawn(kind, target, x, y, z, angle, ticks, glitch, scatter, wave, index) {
        const model = types[kind].create(level)
        if (!model) return
        if (kind === 't') {
            const variant = new $Tag()
            variant.putInt('BucketVariantTag', Math.floor(Math.random() * 2) + 256 * Math.floor(Math.random() * 6)
                + 65536 * Math.floor(Math.random() * 16) + 16777216 * Math.floor(Math.random() * 16))
            model.loadFromBucketTag(variant)
        }
        const f = { model, kind, target, x, y, z, angle, ticks, glitch, scatter, wave, index, age: 0 }
        f.pos = position(f, 0)
        f.prev = f.pos
        fish.push(f)
        if (fish.length > 64 && !scatter) fish.shift()
    }

    function position(f, t) {
        // 从命中点展开，改锁时平滑转向。最后几帧紧跟移动目标的碰撞箱中心。
        if (f.target && !f.target.isRemoved() && f.age > 0) {
            let center = f.target.getBoundingBox().getCenter()
            let follow = Math.min(1, 3 / Math.max(1, f.ticks - f.age))
            f.x += (center.x - f.x) * follow
            f.y += (f.target.getY() - f.y) * follow
            f.z += (center.z - f.z) * follow
            f.mid = center.y - f.target.getY()
        }
        const arc = Math.sin(t * Math.PI)
        if (f.kind === 'w') {
            // 在最高点前翻到侧面，落下时保持鱼身平躺。
            let rise = Math.min(1, t / 0.34)
            let drop = Math.max(0, (t - 0.46) / 0.54)
            let turn = Math.min(1, Math.max(0, (t - 0.14) / 0.30))
            let roll = turn * turn * (3 - 2 * turn)
            let height = 7 * (rise * (2 - rise) - drop * drop)
            return { x: f.x, y: f.y + 1.15 + height - roll, z: f.z, roll,
                yaw: f.angle + 0.09 * Math.sin(12 * t) * arc, pitch: 0,
                size: 8 * (0.2 + 0.8 * rise) }
        }
        const mid = f.mid || 0.45
        const spin = f.glitch === 2
        const a = f.angle + (f.scatter || spin ? 0 : t * 0.75)
        const r = f.scatter ? 4 * t : spin ? 0 : (f.kind === 's' ? 5 : 3.2) * (1 - t * t)
        const x = f.x + r * Math.sin(a)
        const z = f.z + r * Math.cos(a)
        let yaw = a + (f.scatter || f.glitch === 1 ? 0 : Math.PI)
        if (spin) yaw += 3 * tau * t
        else if (f.prev && !f.scatter) {
            let heading = Math.atan2(x - f.prev.x, z - f.prev.z) + (f.glitch === 1 ? Math.PI : 0)
            let turn = heading - f.prev.yaw
            yaw = f.prev.yaw + Math.atan2(Math.sin(turn), Math.cos(turn))
        }
        return { x, y: f.y + mid + (f.scatter ? 1.9 : 0.85) * arc,
            z, yaw, pitch: (t - 0.5) * 0.8,
            size: f.glitch === 4 ? 6 : f.scatter ? 1 - t * t : 1.25 }
    }

    NetworkEvents.dataReceived('csd_seekdeep_wave', event => {
        const world = $Minecraft.getInstance().level
        if (!world) return
        if (world !== level) {
            level = world
            fish.length = 0
        }
        const data = event.getData()
        const wave = data.getInt('wave')
        if (data.getBoolean('redirect')) {
            for (let f of fish) {
                if (f.wave !== wave) continue
                f.target = level.getEntity(data.getInt('target' + f.index))
            }
            return
        }
        const kinds = String(data.getString('fish'))
        // 让发射者从侧面看到整条鲑鱼。
        const angle = kinds === 'w' ? data.getDouble('yaw') : Math.random() * tau
        const x = data.getDouble('x')
        const y = data.getDouble('y')
        const z = data.getDouble('z')
        if (kinds === 'w') splash(x, y, z, 36, 2.2)
        for (let i = 0; i < kinds.length; i++) {
            spawn(kinds.charAt(i), level.getEntity(data.getInt('target' + i)), x, y, z,
                angle + tau * i / kinds.length, data.getInt('duration'), data.getInt('glitch'), false, wave, i)
        }
    })

    ClientEvents.tick(() => {
        const mc = $Minecraft.getInstance()
        if (level !== mc.level) {
            fish.length = 0
            level = mc.level
        }
        if (!level || !mc.player || mc.isPaused()) return
        clock++
        if (clock - received > 240) fps = 0
        if (clock % 20 === 0) {
            total += Math.max(1, mc.getFps())
            if (++samples === 5) {
                mc.player.sendData('csd_seekdeep_fps', { fps: Math.min(9999, Math.round(total / samples)) })
                total = samples = 0
            }
        }
        // 鲸落会在遍历时追加小鱼。等本轮结束后再裁掉最早的模型，避免下标错位。
        for (let i = fish.length - 1; i >= 0; i--) {
            let f = fish[i]
            f.prev = f.pos
            f.age++
            // 模型在第 ticks 个游戏刻移除，上一帧就要抵达落点。
            f.pos = position(f, Math.min(1, f.age / (f.ticks - 1)))
            f.model.tickCount = f.age
            if (f.kind === 'p') f.model.setPuffState(f.age >= 10 ? 2 : f.age >= 7 ? 1 : 0)
            if (f.age < f.ticks) {
                if (f.age % 2 === 0) level.addParticle($Particles.BUBBLE_POP, f.pos.x, f.pos.y, f.pos.z, 0, 0.03, 0)
                if (f.kind === 'w' && f.age % 4 === 0) splash(f.x, f.y, f.z, 16, 1 + f.age / 6)
                continue
            }
            fish.splice(i, 1)
            if (f.kind === 'w') {
                for (let offset = -5; offset <= 5; offset++) {
                    splash(f.x + offset * Math.sin(f.angle), f.y, f.z + offset * Math.cos(f.angle), 7, 0.6)
                }
                for (let j = 0; j < 8; j++) spawn('c', null, f.x, f.y, f.z, tau * j / 8, 13, 0, true)
            } else splash(f.pos.x, f.pos.y, f.pos.z, 5, 0.16)
        }
        if (fish.length > 64) fish.splice(0, fish.length - 64)
    })

    NativeEvents.onEvent($Render, event => {
        if (!fish.length || event.getStage() !== $Stage.AFTER_ENTITIES) return
        const mc = $Minecraft.getInstance()
        if (level !== mc.level) return
        const cam = event.getCamera().getPosition()
        const pose = event.getPoseStack()
        const buffers = mc.renderBuffers().bufferSource()
        const dispatcher = mc.getEntityRenderDispatcher()
        const delta = event.getPartialTick().getGameTimeDeltaPartialTick(false)
        for (let f of fish) {
            let p = f.pos
            let a = f.prev
            let scale = a.size + (p.size - a.size) * delta
            pose.pushPose()
            try {
                pose.translate(a.x + (p.x - a.x) * delta - cam.x, a.y + (p.y - a.y) * delta - cam.y,
                    a.z + (p.z - a.z) * delta - cam.z)
                pose.mulPose($Axis.YP.rotation(a.yaw + (p.yaw - a.yaw) * delta))
                pose.mulPose($Axis.XP.rotation(a.pitch + (p.pitch - a.pitch) * delta))
                pose.scale(scale, scale, scale)
                // 普通鱼抵消离水侧翻。鲸落逐渐撤去补偿，保留原版鲑鱼的侧躺姿态。
                if (f.kind !== 'p') {
                    let roll = f.kind === 'w' ? a.roll + (p.roll - a.roll) * delta : 0
                    pose.mulPose($Axis.ZP.rotationDegrees(90 * (1 - roll)))
                }
                dispatcher.getRenderer(f.model).render(f.model, 0, delta, pose, buffers, 15728880)
            } finally {
                pose.popPose()
            }
        }
    })
})()
