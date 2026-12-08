# 未知构件与答案构件

## 文件与物品

| 路径 | 用途 |
| --- | --- |
| `kubejs/startup_scripts/unknown_mechanism/items.js` | 注册六种物品，四种未知构件共用纹理并加入 `#csd:unknown_mechanisms` |
| `kubejs/startup_scripts/unknown_mechanism/resolve.js` | 根据存档种子为机械手提供确定性解答配方 |
| `kubejs/server_scripts/unknown_mechanism/recipes.js` | 一条序列组装、四条观测配方和黄铜手消耗开关 |
| `kubejs/client_scripts/unknown_mechanism/display.js` | 中英文名称、JEI 解答和观测说明 |
| `kubejs/assets/csd/textures/item/{unknown_mechanism,incomplete_unknown_mechanism,answer_mechanism}.png` | 项目提供的三张 16×16 纹理，由物品注册自动生成模型 |
| `kubejs/.gitignore` | 开放本报告所在目录 |

新增物品为 `csd:unknown_mechanism_a`、`csd:unknown_mechanism_b`、`csd:unknown_mechanism_c`、`csd:unknown_mechanism_d`、`csd:incomplete_unknown_mechanism` 和 `csd:answer_mechanism`。本设计以独立 ID 保证四种状态能被黄铜漏斗、列表过滤器和部署配方准确区分。四种状态共用名称、普通提示和纹理，可以用 F3+H、普通匹配条件或过滤样本辨别。

## 加工

- **组装**使用 `csd:crushed_wheel`。机械手消耗一个黄油猫引擎，循环一次。序列组装以权重 `1, 1, 1, 1` 抽取一个完成品。
- **解答**使用手持薛定谔的猫的机械手。消耗一个未知构件并产出一个结果。正确状态产出答案构件，其他状态产出废物构件 `csd:waste_mechanism`。猫保留。所有新组装的状态都可直接解答。
- **观测**使用手持黄铜手的机械手。副产物对应输入状态，默认每次消耗一个黄铜手。把 `recipes.js` 的 `consumeBrassHand` 改为 `false` 并重载后，部署配方保留黄铜手。 [KubeJS Create 部署配方](https://kubejs.com/wiki/addons/create#deploying)

| 观测输入 | 状态产物 | 确定性副产物 |
| --- | --- | --- |
| A | B | 红石 ×1 |
| B | C | 红石 ×1 |
| C | D | 萤石粉 ×1 |
| D | A | 萤石粉 ×1 |

连续两次观测得到红红、红萤、萤萤、萤红时，当前状态分别是 C、D、A、B。只观测正确状态的前驱一次，剩余三个状态直接解答，按等权供料计算，答案和错误产物各占 50%，每四件期望消耗一个黄铜手。完全跳过观测则为 25% 和 75%。

## 存档种子与 JEI

当前环境为 Minecraft 1.21.1、NeoForge 21.1.255、Create 6.0.10、KubeJS 2101.7.2-build.381、KubeJS Create 2101.3.1-build.18、Create 生物科技 2.0.1。已通过本地 JAR 和 ProbeJS 核对接口。普通部署支持四个输出，机械手原生流程输出两件观测产物，并通过 `shouldKeepHeldItem()` 保留催化材料。序列组装使用独立的权重抽取流程。

首轮数据包配方加载时不能假设世界已加载。纯 KubeJS 已可通过 `NativeEvents.onEvent` 监听 Create 的 `DeployerRecipeSearchEvent`，在机械手实际查询时访问 `MinecraftServer.getWorldData().worldGenOptions()`。安装包中的 Create Sandustry 也使用该事件给机械手提供条件配方。现有脚本的持久化示例以玩家数据为主，此机制用同种子可重算的结果，因此无需为存档写入额外信息。

脚本以 `WorldOptions.CODEC` 和 `NbtOps.INSTANCE` 提取种子的精确 SNBT 长整数文本，保留负号及 `L` 后缀。将其接到 `csd:unknown_mechanism/` 后，使用 FNV-1a 32 位哈希及 MurmurHash3 的 32 位终结混合，取最低两位映射到 A、B、C、D。哈希使用 `Math.imul` 进行固定的 32 位整数乘法。存档种子从未作为 JavaScript Number 传递。服务端实例的弱引用缓存只保存结果索引，服务器重启后根据同一算法重算。

动态解答只匹配四种未知构件与薛定谔的猫这一对输入。Create 普通部署优先级为 50，序列组装为 100，此处使用 75。查询事件返回的是普通的 `DeployerApplicationRecipe`，每状态预先构造正确和错误两种可选配方，仅提交当前种子对应的一种。动态配方由服务端机械手使用，客户端同步正常数据包配方和实际输出即可。JEI 显示组装与观测配方，在未知构件、答案构件和现有错误产物的信息页说明如何部署，以及怎样通过观测达到长期 1:1。当前世界的正确状态不作为配方或提示同步到客户端。

## 验收范围

- 使用整合包自带 Rhino 执行四个脚本，以模拟 KubeJS 和 Create 事件检查六个注册项、共用纹理、双语名称、组装权重、四个观测结果、解答输入、催化剂保留标志、JEI 信息条目及不匹配时的行为。
- 使用实际 Minecraft `WorldOptions.CODEC` 和 `NbtOps` 验证了 Java `long` 两端极值、大于 JavaScript 安全整数的相邻种子以及小种子都保留精确文本。用 100,000 个连续种子验证分布，并验证误差界限、世界实例隔离及 1:3 与 1:1 路由。
- 核对六个注册项的纹理引用。四种未知构件共用项目提供的 `unknown_mechanism.png`，半成品和答案构件指向各自的 16×16 纹理。

当前整合包已注册 `csd:crushed_wheel`，搜索现有脚本、配置与数据包时没有找到其生存获取配方。临时验收可以通过指令准备这项原料。游戏内尚需重启后验证注册与资源、部署器在传送带和置物台上的处理、连续物流输出、JEI 显示、重载、进出存档和专用服务器启动。纯 KubeJS 公共事件已提供所需接入点，因此本次没有主模组改动或接入提示词。
