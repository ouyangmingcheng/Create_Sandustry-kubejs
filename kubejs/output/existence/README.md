# 「有无相生」产线交付报告

## 文件与物品

| 文件或目录 | 内容 |
| --- | --- |
| `kubejs/startup_scripts/existence/items.js` | 注册 86 种物品并为客户端、服务端共享碎片表 |
| `kubejs/client_scripts/existence/tooltips.js` | 注册中英文名称和 Tooltip 翻译 |
| `kubejs/client_scripts/existence/jei.js` | 将创造栏隐藏的碎片提供给 JEI |
| `kubejs/server_scripts/existence/{compacting,exact_cover}.js` | 新增 Create 配方 |
| `kubejs/server_scripts/existence/attribute_tags.js` | 为 Create 属性过滤器生成九个属性位标签 |
| `kubejs/assets/csd/textures/item/existence/` | 86 张 16×16 RGBA PNG |
| `kubejs/output/existence/generate_textures.py` | 使用同一像素模板和九位属性生成纹理 |
| `kubejs/output/existence/existence_random_output_integration.md` | 主模组接入任务 |
| `kubejs/.gitignore` | 只开放此功能的输出子目录供 Git 跟踪 |

物品为 `csd:existence/nothing`、`csd:existence/existence` 和 `csd:existence/existence_fragment_<i>_<j>_<k>`，其中 `1 ≤ i < j < k ≤ 9`。例如 `csd:existence/existence_fragment_1_3_5` 对应亮起第 1、3、5 位。旧版三位连写的碎片 ID 通过注册表别名解析到新 ID。碎片在 KubeJS 创造栏和创造模式搜索中隐藏。KubeJS 注册 API 根据 `.texture()` 生成 `csd:item/existence/…` 模型。语言由 `ClientEvents.lang` 加载。

Create 属性过滤器以物品标签匹配属性位。放入 `1_3_5` 碎片作为参考物品，可以分别选择「标签为 `#csd:existence/attribute/1`」、`/3` 或 `/5`。每个属性位标签包含 28 种碎片和「无」。将这三个标签设为「全部匹配」时，`1_3_5` 碎片和「无」都会通过。

## 原料与加工

| 候选 | 依据与用途 |
| --- | --- |
| `kaleidoscope_cookery:trash_can` | 厨房原生物品垃圾桶，JAR 有合成配方 |
| `ae2:condenser` | 物质聚合器默认 TRASH 模式，可销毁物品、流体或可存储的资源，JAR 有合成配方 |
| `sophisticatedbackpacks:void_upgrade`、`advanced_void_upgrade` | 可制作的精妙背包销毁升级，需安装在背包中才能工作，保留为候选 |
| AE2 无线终端垃圾页、TrashSlot | 界面销毁入口，无对应的独立垃圾桶材料 |
| `supplementaries:ash` | 烈焰煤处理副产物 |
| `createaddition:straw` | 本包无用构件旧配方也会产出 |
| `minecraft:beetroot_seeds` | 原版甜菜收获会积压的种子 |
| `minecraft:poisonous_potato` | 可积压的种植副产物，已有旧无用构件用途，保留为可选原料 |

垃圾构件 `csd:void_mechanism` 与无用构件 `csd:useless_mechanism` 通过已有序列组装获取。产线使用 282 条 Create 原生配方，ID 归入 `csd:existence/`。

| 类型 | 数量 | 内容 |
| --- | ---: | --- |
| 动力搅拌 | 280 | 三个明确的碎片 ID 各消耗一个，获得一个「有」 |
| 动力压块 | 2 | 两类构件各一个压成「无」，以及「有」与「无」各一个压成 `ae2:singularity` |

压块的数量和热条件在 `compacting.js` 中设置，默认无需加热。Create 6.0.10 的动力压制由 `PressingBehaviour` 推进机器循环，当前压制路径未读取配方的 processingTime 来决定长短，因此使用机器原生加工节奏。

## 随机粉碎与 AE2

随机粉碎需主模组支持，当前版本的「无 → 随机有之碎片」未接入。产线的下游配方可用指令取得碎片后验收，例如使用 `123`、`456`、`789`。本次没有新增机器或变更 JAR。调用链及批量输出槽位约束见同目录接入任务。

AE2 19.2.20 的奇点由 `CondenserBlockEntity.addPower()`、`fillOutput()` 和 `getOutput()` 执行。整合包在 `config/ae2-common.toml` 中将 `[condenser].singularity` 从默认的 256,000 提高到 512,000 件物品或桶等当量。量子纠缠奇点使用单独的变换配方。 [AE2 官方物质聚合器说明](https://guide.appliedenergistics.org/1.21/items-blocks-machines/condenser/)

## 验收

静态检查覆盖 84 个不同的三属性碎片、280 个不同的无序精确覆盖、每份配方 3 个输入和每种碎片恰好参与 10 条配方。独立的物品 ID 支持按具体碎片设置黄铜漏斗过滤；配方使用 Create 原生混合分类和搅拌盆匹配，允许盆中额外库存。检查了当前的 KubeJS JEI 隐藏规则，未发现适用于这些新 ID 的条目。

使用脚本环境模拟 KubeJS 事件并检查 86 个物品、每种语言 88 个新增键、84 份 Tooltip、280 条精确覆盖配方和 2 条压块配方。逐张解析 PNG 验证像素坐标与属性编号，86 张 PNG 均有效且内容唯一。重复运行生成器后，文件哈希及修改时间均相同。以 1× 和 8× 检查了无、有和三个代表性碎片。

游戏内仍需完整重启后检查注册日志、JEI、纹理、语言和 Tooltip，再验证 `/reload`、合法与重叠组合、缺少碎片、盆内额外库存、漏斗过滤、连续生产及压制奇点。随机产物测试随主模组接入执行。
