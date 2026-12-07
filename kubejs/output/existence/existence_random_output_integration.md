# 沙金工艺主模组开发任务：支持粉碎轮从物品标签随机产出

请在当前沙金工艺主模组项目中实现粉碎轮的标签产物。目标环境是 Minecraft 1.21.1、NeoForge 21.1.255、Create 6.0.10、KubeJS 2101.7.2-build.381、KubeJS Create 2101.3.1-build.18。动手前核对本项目的实际依赖、配方注册和 Create 兼容代码。

## 功能要求

- 配方产物可引用物品标签。每消耗一件有效输入，粉碎轮在服务端结算时从该标签的不同注册物品中等概率抽取一个，产出一件。整组输入中的每件独立抽取，可以重复抽中同一物品。
- 标签成员由数据包或 KubeJS 声明。主模组实现通用能力，具体物品、标签及使用此功能的配方由整合包维护。第一版实现单次等概率抽取即可。
- 标签在正常的资源加载与 `/reload` 后生效。后续结算读取当前有效标签，已经结算的产物保留原物品。不要在配方加载或 JEI 预览时抽签。
- 缺失或为空的标签应给出带配方 ID 和标签 ID 的诊断。必须在清空输入前验证可抽取性。若重载使正在加工的配方失效，保留输入并复用机器可恢复或可取回的路径，避免物品消失。
- 复用 Create 粉碎轮现有的供料、计时及下游输出路径。不要新增机器、占位物品、后台扫描或独立补丁模组。普通粉碎配方、磨制回退、原有概率结果及其 JEI 展示应继续正常工作。

## 对数据包和 KubeJS 的接口

建议注册主模组序列化器 `<实际主模组 ID>:tag_crushing`，并用以下形状声明配方。保留一个标签 ID，`count` 默认 1，第一版只接受 1。时间字段以项目最终 codec 为准，并确保交付时给出实际可用的 JSON 和 KubeJS 示例。

```json
{
  "type": "<实际主模组 ID>:tag_crushing",
  "ingredients": [{ "item": "csd:existence/nothing" }],
  "processing_time": 100,
  "result": {
    "tag": "csd:existence/fragments",
    "count": 1
  }
}
```

整合包可通过 `ServerEvents.tags('item', …)` 将现有 `global.existenceFragments` 中的每个 `'csd:' + fragment.path` 加入标签，并在 `ServerEvents.recipes` 中通过 `event.custom(...).id('csd:existence/random_fragment')` 注册上面的配方。标签的 84 个成员分别是 `csd:existence/existence_fragment_<i>_<j>_<k>`，每种概率为 1/84。这是验收实例，无需在主模组源码内注册这些物品或内置这条配方。 [KubeJS 标签接口](https://kubejs.com/wiki/tutorials/tags)

## 当前 Create 执行路径及建议落点

- 安装版 Create 的 `CrushingWheelControllerBlockEntity.findRecipe()` 先查 `AllRecipeTypes.CRUSHING`，再查 `MILLING`。控制器接收 `StandardProcessingRecipe`。优先验证自有序列化器配合 `CrushingRecipe` 子类能否沿用现有 `CRUSHING` RecipeType、机器查找和 JEI 分类。若验证发现限制，再增加实际需要的兼容挂钩。普通 Create 配方格式应保持兼容。
- `CrushingWheelControllerBlockEntity.tick()` 在服务端剩余时间低于 20 且尚未应用配方时调用 `applyRecipe()`，然后标记 `ProcessingInventory.appliedRecipe`。原方法读取第 0 槽数量，先清空输入，再对每件调用一次 `StandardProcessingRecipe.rollResults(level.random)`。新配方在消耗前解析并校验本次结算使用的物品标签快照，然后使用服务端 RNG 从成员中等概率选择并创建新栈。
- 普通 `ProcessingRecipe.rollResults` 对各 `ProcessingOutput` 独立判定。普通 `CrushingRecipe.getMaxOutputCount()` 返回 7。标签型产物应保留为一个逻辑结果，候选成员无需展开成普通概率产物。
- **批量容量必须一并处理。** `applyRecipe()` 在 `ItemHelper.addToList` 合并结果后，从第 1 槽写入长度为 32 的 `ProcessingInventory`，超出 31 个结果栈便会截断。例如整组 64 件「无」可能抽出 64 个不同碎片。可以分批结算并保留未处理输入，或持久化已抽中的溢出结果并在输出槽释放后交付。任何方案都需覆盖已经入库的整组输入、输出阻塞、存盘重启和拆机，还需防止重复抽取或结算。若每轮只处理部分输入，仍应经正常流程处理剩余物品及配方余留物。
- 为配方提供 JSON 和网络编解码。同步标签引用，使用当前正确的标签集合做匹配与展示。JEI 优先沿用粉碎分类，标明「从标签中随机产出 1 件」，可查询候选成员，并验证按碎片查找配方能追溯到该粉碎途径。使用安装版字节码核对细节，若需控制器兼容挂钩，也检查 Sable 与 Create Cyber Goggles 对同一方块实体的兼容代码。 [Create 对应版本源码](https://github.com/Creators-of-Create/Create/tree/mc1.21.1-6.0.10)

## 验收

1. 单件加工恰好产出 1 件。固定 RNG 覆盖标签首尾成员和单成员边界，验证标签内所有物品可抽中。
2. 用测试标签及可控随机序列，让 64 件输入产出超过 31 个不同结果。通过掉落物、漏斗、传送带及能力接口验证整批供料和输出，核对输入与输出数量守恒。覆盖全部抽中同一物品、输出堵塞、存档重启、拆机和连续批次。
3. 验证空标签、缺失标签、非法数量和重载后成员变化。重载时分别覆盖尚未消耗的输入和已抽取但尚未交付的产物。
4. 验证数据包和 KubeJS 两种声明方式、专用服务器和客户端配方同步、JEI 预览与反查。回归普通粉碎、磨制回退以及现有 Create 附属兼容。
5. 交付主模组代码、可直接使用的序列化器 ID 与配方示例、实际测试结果和未通过或尚未运行的项目。
