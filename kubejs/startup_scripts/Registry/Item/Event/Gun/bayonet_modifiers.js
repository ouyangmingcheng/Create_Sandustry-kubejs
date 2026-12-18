;(function registerBayonets() {
    const swiftId = 'csd:swift_bayonet_attachment_modifier'
    const lightningId = 'csd:lightning_bayonet_attachment_modifier'
    const precisionId = 'csd:precision_bayonet_attachment_modifier'
    const bayonetIds = [swiftId, lightningId, precisionId]
    const $ModifierItem = Java.loadClass('io.redspace.irons_artifice.modifier.ModifierItem')
    const $Bayonet = Java.loadClass('io.redspace.irons_artifice.modifier.modifiers.BayonetAttachmentModifier')
    const $AttachmentMap = Java.loadClass('io.redspace.irons_artifice.item.AttachmentMap')
    const $Components = Java.loadClass('io.redspace.irons_artifice.registry.DataComponentRegistry')
    const $Location = Java.loadClass('net.minecraft.resources.ResourceLocation')
    const $HashMap = Java.loadClass('java.util.HashMap')
    const swiftModel = $Location.parse('csd:swift_bayonet')
    const lightningModel = $Location.parse('csd:lightning_bayonet')
    const precisionModel = $Location.parse('csd:precision_bayonet')
    const $Properties = Java.loadClass('net.minecraft.world.item.Item$Properties')
    const $Tooltip = Java.loadClass('net.neoforged.neoforge.event.entity.player.ItemTooltipEvent')
    const $Translatable = Java.loadClass('net.minecraft.network.chat.contents.TranslatableContents')

    StartupEvents.registry('item', event => {
        // 槽位校验和组件写入完全交给原模组，避免装配时回调脚本构建补丁。
        for (const id of bayonetIds) {
            event.createCustom(id, () => new $ModifierItem(new $Properties().stacksTo(1), new $Bayonet()))
        }
    })

    NativeEvents.onEvent($Tooltip, event => {
        const id = event.getItemStack().id
        if (bayonetIds.indexOf(id) < 0) return
        const key = 'item.' + id.replace(':', '.') + '.'
        const lines = event.getToolTip()
        let pos = Math.min(1, lines.size())
        for (let i = 0; i < lines.size(); i++) {
            let content = lines.get(i).getContents()
            if (!(content instanceof $Translatable)) continue
            if (String(content.getKey()) === 'irons_artifice.tooltip.when_used_as_modifier') pos = i + 1
            if (String(content.getKey()) === 'irons_artifice.modifier.bayonet') {
                pos = i + 1
                break
            }
        }
        if (id === precisionId) {
            lines.add(pos++, Text.translate(key + 'spread'))
            lines.add(pos, Text.translate(key + 'speed'))
            return
        }
        lines.add(pos++, Text.translate(key + 'speed'))
        lines.add(pos++, Text.translate(key + (id === lightningId ? 'chain' : 'knockback')))
        lines.add(pos, Text.translate(key + 'hunger'))
    })

    function registerClientModels(syncModel) {
        const $Renderers = Java.loadClass('io.redspace.irons_artifice.client.gun.AttachmentRenderableRegistry')
        const $Renderer = Java.loadClass('io.redspace.irons_artifice.client.gun.AttachmentGeoRenderer')
        const $Model = Java.loadClass('io.redspace.irons_artifice.client.gun.SimpleItemGeoModel')
        const $GunScreen = Java.loadClass('io.redspace.irons_artifice.menu.GunModifierScreen')
        const $BeforeRender = Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Render$Pre')

        function registerModel(modelId, name) {
            const geo = new $Model('csd', name, name + '_attachment_modifier', 'empty')
            $Renderers.register(modelId, new $Renderer(geo))
        }
        registerModel(swiftModel, 'swift_bayonet')
        registerModel(lightningModel, 'lightning_bayonet')
        registerModel(precisionModel, 'precision_bayonet')

        // 预览绘制的是菜单打开时保留的 gunstack。直接读取配件槽共用的容器，
        // 避免每帧复制背包，也不依赖服务端更新后玩家手中的物品引用。
        NativeEvents.onEvent($BeforeRender, event => {
            const screen = event.getScreen()
            if (!(screen instanceof $GunScreen)) return
            const menu = screen.getMenu()
            const slots = menu.getModifierSlots()
            if (!slots.isEmpty()) syncModel(menu.gunstack, slots.get(0).container)
        })
    }

    StartupEvents.postInit(() => {
        const $Tick = Java.loadClass('net.neoforged.neoforge.event.tick.PlayerTickEvent$Post')
        const $EquipmentChange = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingEquipmentChangeEvent')
        const $ServerPlayer = Java.loadClass('net.minecraft.server.level.ServerPlayer')
        const $GunItem = Java.loadClass('io.redspace.irons_artifice.item.GunItem')
        const $GunContainer = Java.loadClass('io.redspace.irons_artifice.menu.GunContainer')
        const $Attributes = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
        const $AttributeModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
        const $Operation = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
        const swiftBayonet = Item.getItem(swiftId)
        const lightningBayonet = Item.getItem(lightningId)
        const precisionBayonet = Item.getItem(precisionId)
        const attachmentType = $Components.ATTACHMENT.get()
        const ironModel = $Location.parse('irons_artifice:iron_bayonet')
        const speedId = $Location.parse('csd:bayonet_sprint')
        const swiftBoost = new $AttributeModifier(speedId, 0.7, $Operation.ADD_MULTIPLIED_TOTAL)
        const lightningBoost = new $AttributeModifier(speedId, 0.5, $Operation.ADD_MULTIPLIED_TOTAL)
        const precisionSlow = new $AttributeModifier(speedId, -0.2, $Operation.ADD_MULTIPLIED_TOTAL)
        const exhaustionPerTick = 0.05
        const swiftKnockback = 1.0

        // 共用一个挂点，混装时按闪电、迅捷、精准的顺序选取模型和效果。
        function equipped(slots) {
            if (slots.countItem(lightningBayonet) > 0) return lightningModel
            if (slots.countItem(swiftBayonet) > 0) return swiftModel
            if (slots.countItem(precisionBayonet) > 0) return precisionModel
            return ironModel
        }

        // 客户端预览和服务端手持模型只更新显示用的挂点，保留原生 modifier_patch。
        function syncModel(stack, slots) {
            if (!(stack.getItem() instanceof $GunItem)) return
            const attachment = stack.getComponents().get(attachmentType)
            if (!attachment) return
            const models = attachment.attachments()
            const current = models.get('attachment_bayonet')
            if (!ironModel.equals(current) && !swiftModel.equals(current) &&
                !lightningModel.equals(current) && !precisionModel.equals(current)) return
            const desired = equipped(slots || new $GunContainer(stack))
            if (desired.equals(current)) return
            const updated = new $HashMap()
            updated.putAll(models)
            updated.put('attachment_bayonet', desired)
            const replacement = new $AttachmentMap(updated)
            stack['update(net.minecraft.core.component.DataComponentType,java.lang.Object,java.util.function.UnaryOperator)'](
                attachmentType, attachment, () => replacement
            )
        }

        if (Platform.isClientEnvironment()) registerClientModels(syncModel)
        NativeEvents.onEvent($EquipmentChange, event => {
            if (event.getEntity() instanceof $ServerPlayer) syncModel(event.getTo())
        })

        const $Compose = Java.loadClass('io.redspace.irons_artifice.api.ComposeShotEvent')
        const $Priority = Java.loadClass('net.neoforged.bus.api.EventPriority')
        const $Shot = Java.loadClass('io.redspace.irons_artifice.data.ShotComponents')
        const $Value = Java.loadClass('io.redspace.irons_artifice.data.Value')
        const nativeChargeSpread = 4
        const precisionChargeSpread = -2

        // 两端都先抵消原模组随后加上的 4°，再应用精准刺刀的冲锋修正。
        NativeEvents.onEvent($Priority.LOWEST, $Compose, event => {
            if (!$GunItem.isChargingBayonet(event.getEntity())) return
            const shot = event.getShotProfile()
            if (equipped(new $GunContainer(shot.itemStack())) !== precisionModel) return
            const spread = shot.value($Shot.SPREAD)
            shot.components().set($Shot.SPREAD, $Value.of(spread - nativeChargeSpread + precisionChargeSpread))
        })

        NativeEvents.onEvent($Tick, event => {
            const player = event.getEntity()
            if (!(player instanceof $ServerPlayer)) return
            const speed = player.getAttribute($Attributes.MOVEMENT_SPEED)
            const charging = player.isAlive() && !player.isSpectator() && $GunItem.isChargingBayonet(player)
            const model = charging ? equipped(new $GunContainer(player.getUseItem())) : ironModel

            // 精准刺刀在整个冲锋期间减速，只有迅捷和闪电刺刀需要疾跑并额外消耗饱食度。
            if (model === precisionModel) {
                speed.addOrUpdateTransientModifier(precisionSlow)
                return
            }
            if (model === ironModel || !player.isSprinting()) {
                if (speed.hasModifier(speedId)) {
                    // 显式选择 ResourceLocation 重载，避免 Rhino 与 AttributeModifier 重载混淆。
                    speed['removeModifier(net.minecraft.resources.ResourceLocation)'](speedId)
                }
                return
            }
            speed.addOrUpdateTransientModifier(model === lightningModel ? lightningBoost : swiftBoost)
            player.causeFoodExhaustion(exhaustionPerTick)
        })

        const $DamagePost = Java.loadClass('net.neoforged.neoforge.event.entity.living.LivingDamageEvent$Post')
        const $DamageTypes = Java.loadClass('net.minecraft.world.damagesource.DamageTypes')
        const $Kinetic = Java.loadClass('io.redspace.ironslib.kinetic_weapon.KineticWeaponHandler')
        const $Living = Java.loadClass('net.minecraft.world.entity.LivingEntity')
        const $Chain = Java.loadClass('io.redspace.irons_artifice.modifier.on_hit_handlers.ChainLightningOnHit')
        const $Lightning = Java.loadClass('io.redspace.irons_artifice.modifier.modifiers.ChainLightningModifier')
        const $Utils = Java.loadClass('io.redspace.irons_artifice.utils.Utils')
        const $AABB = Java.loadClass('net.minecraft.world.phys.AABB')

        // 电击弹芯的原生回调固定发出两道电弧。刺刀沿用其判定与粒子，只结算一道。
        function chainLightning(player, victim, damage) {
            const level = player.serverLevel()
            const start = victim.getBoundingBox().getCenter()
            const radius = $Chain.RADIUS
            const area = $AABB.ofSize(start, radius, radius, radius).inflate(1)
            const targets = []
            for (let entity of level.getEntitiesWithin(area)) {
                if (!(entity instanceof $Living) || entity.getId() === victim.getId()) continue
                if (!entity.canBeHitByProjectile() || !$Utils.canHarm(player, entity)) continue
                if (entity.getBoundingBox().getCenter().distanceToSqr(start) >= radius * radius) continue
                if ($Utils.hasLineOfSight(victim, entity)) targets.push(entity)
            }

            const random = player.getRandom()
            let end
            if (targets.length > 0) {
                let target = targets[random.nextInt(targets.length)]
                end = target.getBoundingBox().getCenter()
                target.attack(player.damageSources().indirectMagic(player, player), damage * $Chain.DAMAGE_MULTIPLIER)
            } else {
                // 没有可传导的目标时，仍然显示一道向周围散开的电弧。
                end = start.add((random.nextFloat() - 0.5) * radius, (random.nextFloat() - 0.5) * radius,
                    (random.nextFloat() - 0.5) * radius)
            }
            const steps = Math.max(1, Math.floor(start.distanceTo(end) * 6))
            const trail = $Lightning.LIGHTNING_TRAIL.get()
            for (let i = 0; i < steps; i++) {
                let point = start.lerp(end, i / steps)
                $Utils.spawnParticles(level, trail, point.x, point.y, point.z, 1, 0, 0, 0, 0.01, true)
            }
        }

        NativeEvents.onEvent($DamagePost, event => {
            const source = event.getSource()
            const player = source.getPlayer()
            if (!(player instanceof $ServerPlayer) || !source.isDirect() || event.getNewDamage() <= 0) return
            if (!$GunItem.isChargingBayonet(player) || !source['is(net.minecraft.resources.ResourceKey)']($DamageTypes.PLAYER_ATTACK)) return
            const model = equipped(new $GunContainer(player.getUseItem()))
            if (model !== swiftModel && model !== lightningModel) return
            const victim = event.getEntity()
            // 原模组先记录刺中目标，再按玩家近战伤害结算。排除普通攻击和电弧自身的伤害。
            if ($Kinetic.stabbedEntities(player, entity => entity.getId() === victim.getId()) === 0) return
            if (model === swiftModel) {
                let yaw = player.getYaw() * Math.PI / 180
                victim.knockback(swiftKnockback, Math.sin(yaw), -Math.cos(yaw))
            } else {
                chainLightning(player, victim, event.getOriginalDamage())
            }
        })
    })
})()
