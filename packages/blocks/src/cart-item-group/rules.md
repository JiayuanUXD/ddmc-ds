# 购物车商品分组（CartItemGroup）设计与实现规范

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；(d) 等由接手 T4 同日按新增的测试更新；接手 T7 按数量/勾选改为页面变量受控再更新；只写仓库里能核实的内容）：
- (a) API：事件载荷与命名符合——`itemCheck`（`{ id, checked, checkedIds }`）、`itemQuantityChange`（`{ id, quantity, quantities, totalQuantity }`）、`itemPress`（`{ id }`）、`clearExpired`（`{ count }`）；`checkedIds`/`quantities`/`totalQuantity` 是点击之后的完整新值（接手 T7）。新增可选 props `quantities`（商品 id → 数量）、`checkedIds`、`expiredVisible`（默认 true），传了就以它们为准，不传时退回 `items[].quantity`/`items[].checked`（`index.tsx:17`–`:33`）。勾选改为多选语义：`SelectButtonOption selectionMode="multiple"`（`index.tsx:82`，`role="checkbox"`，复验收 §4 次要-6，接手 T7）；
- (b) 视觉证据：历史对照表（`docs/superpowers/reports/2026-09-29-phase4-5-evidence/`） §4.4 共 9 行（一致 8、偏差 1：商品行元素间距 8 vs 9，≤ 2px 按主会话裁定不处理），`verify-table.mjs` 0 失败（接手 T14 建表，证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/`；整修 A 复跑 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/`）。接手整修 A 改正：商品图 75×75（`cart-item-group.image-size`）、白底圆角 9、图片 contain、上叠 #F8F8F8 正片叠底（`cart-item-group.image-overlay`）；商品名 14/16/400；划线价 12/14 #808080（`type-strike-12 text-tertiary`）；失效区标题 14/16/400 #1A1A1A；「清空失效商品」14/16 红字（`color.status.error`）。商品图里的叠色层是定位元素，会画在左边勾选框 44 热区（向右探出 10、与商品图相隔 `space.8`）之上，所以勾选框加 `z-sticky`，与改版前一样由勾选框占住这 2px；计算样式用例 `packages/blocks/test/browser/restore.test.tsx`「建议修复 6」。旧表（复验收逐行核对 `docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/ra-logs/table-verify.txt` 判为不符的行）已整篇替换；接手 T7 只改语义与受控方式，视觉不变（两个示例的截图基准不变）；
- (c) 示例：契约变体 2 个（default、with-expired），示例 2 个（`cart-item-group.demos.tsx:8`、`:43`），一一对应；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:92`–`:96`（`itemCheck` `{ id: 'c1', checked: false, checkedIds: ['c2'] }`、`itemQuantityChange` `{ id: 'c1', quantity: 3, quantities: { c1: 3, c2: 1 }, totalQuantity: 4 }`、`itemPress` `{ id: 'c1' }`、`clearExpired` `{ count: 1 }`（with-expired 变体）），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`，勾选是 checkbox，聚焦后按空格；其余按 Enter）两组逐条执行，断言恰好发出一次、载荷符合契约（接手 T4、T7）；真实页面——`packages/page/test/browser/cart-page.test.tsx:44`–`:114`（点「+」数量真的加一、合计/已减/件数/TabBar 角标按算式同步变化；取消勾选、全选、清空失效商品；页面里没有 `role="radio"`，接手 T7）；层级——「清空失效商品」用 `z-sticky` 抬到带 `opacity-disabled` 的失效商品行之上（接手 T4，热区才不被盖住），根节点 `isolate` 把这个层级关在楼层里、不盖过页面上更早出现的 `z-sticky` 层（如沉浸式头部的状态栏），与 ProductCard 同一做法（接手 T4 修复轮 1，评审 M-3；`packages/blocks/test/browser/blocks.test.tsx:506`）；
- 转为 stable 的条件：对照表已逐行重做（接手 T14，见 (b)），表里「偏差」行由设计负责人认可或修复（复验收 §3 C4 的「真实页面里数量、合计随操作变化」与多选语义已由接手 T7 完成）。

## 什么时候用

购物车页的商品分组：普通商品、满减/满折/返券/满赠/M元N件/组合随心配等活动商品组、失效商品区、猜你喜欢和空态。一个分组或一类活动放一个实例，购物车页放了多个。全场换购用 `CartExchange`，不放在这里。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- `sessionAdded: true` 但没有购物车共享会话，或会话里没有加购商品 → 整个楼层不渲染
- 同时写商品自己的 `checked`、`quantity` 和楼层的 `checkedIds`、`quantities` → 传了 `checkedIds` 就以它为准，`quantities` 里有的商品也以它为准
- `emptyState` 只在 `items` 为空时显示
- 想隐藏分组标题 → `showTitle` 不传也显示（只在没有 `activity` 时显示），要写 `false`；`title` 默认「自营生鲜」

## 1. 结构与排版
- 分组卡片包裹在售商品列表，支持多选勾选框（`SelectButtonOption selectionMode="multiple"`，`role="checkbox"`）、商品图片、标题规格及 `Stepper variant="shopping"` 步进器。
- 支持可选的失效商品区，支持一键清空失效商品。

## 2. 状态与交互
- 勾选变化触发 `itemCheck`，载荷 `{ id, checked, checkedIds }`；`checkedIds` 是点击之后全部已勾选的商品 id（按列表顺序）。
- 数量变化触发 `itemQuantityChange`，载荷 `{ id, quantity, quantities, totalQuantity }`；`quantities` 是点击之后全部商品的数量，`totalQuantity` 是它们的和（页面用它更新 TabBar 购物车角标）。
- 商品点击触发 `itemPress` 事件。
- 清空失效商品触发 `clearExpired` 事件；楼层自己不删数据，页面把 `expiredVisible` 设为 false 后失效区消失。
- 页面用法（`content/pages/cart/page.json`）：`quantities`、`checkedIds`、`expiredVisible` 绑定页面变量 `cartQuantities`、`cartCheckedIds`、`expiredVisible`；`itemQuantityChange` → `set cartQuantities = $event.quantities` + `set cartCount = $event.totalQuantity`；`itemCheck` → `set cartCheckedIds = $event.checkedIds`；`clearExpired` → `set expiredVisible = false`。结算栏 CartSettleBar 读同两个变量实时计算合计。

## 3. 变量约束
- 使用 `vars.color.bg.card`、`vars.color.bg.page` 与 `vars.color.border.subtle`。
- 文本使用 `type-header-16`、`type-standard-14`、`type-standard-12`、`type-standard-11`、`type-strike-12`；「清空失效商品」颜色 `vars.color.status.error`（接手整修 A）。
- 尺寸使用 `vars.cartItemGroup.imageSize`（75，接手整修 A）、`vars.size['44']`、`vars.size['18']`，商品图叠色 `vars.cartItemGroup.imageOverlay`，禁止任何数字硬编码。

showTitle可隐藏商品分组标题，默认显示；购物车页面当前关闭以聚焦换购。

## 购物车促销楼层（2026-11-09）

activity为可空的业务活动头，复用现有商品组和CartProductCard，不为满减/满折/返券等复制商卡。kind区分满减、满折、返券、满赠、换购、M元N件、组合随心配和第N件；qualification独立表达资格，description/label/actionText由业务提供，repeatable记录每满语义，组件不从文案推算规则。无活动入口回调时只显示静态说明。CartActivityHeader由商品组与CartExchange共享，复用Tag/OptionalPressable/Icon，红底白字标签使用已有10/12 medium文字变量；卡片内边距与活动头均9，活动样式取消旧组额外的内层留白。

赠品通过gifts单独建模，满赠时嵌入同一卡片、位于参与商品前，复用CartGiftCard activity布局；普通在售items不伪装零元赠品。库存与资格分开，赠完不允许选择。多赠品按原稿两条赠品行展示。

### 已读取来源

Bn9R2vKLyTWAeYNxGyODhq：5554:229414（每满60减20）、5554:230062/230711（满折）、5554:232853/233522（返券）、5554:236093/236329/236331/236177（满赠）、5554:257738（赠完）、5554:256426/256943（多赠品）、5554:263710/264326（固定金额任选）、5554:264958/265135（组合随心配）、5554:266874（每第2件）。已读取上下文和随附截图，并用完整满赠和组合随心配截图检查排版。

### 展示快照与原稿冲突

activity-examples中的数值用于设计状态展示，不是生产计算规则。满减未达6.6元由同一“每满60元立减20元”示例及6份8.9元计算得到，属于演示数据，非原稿逐字文案。源稿5554:230711正文为折扣、标签却写满减，当前按正文归为满折；源稿5554:263710标签2件88元、正文16元，当前展示正文一致的2件16元；5554:265135正文为组合随心配、标签却写2件88元，当前归为组合随心配。固定金额任选达标的金额口径尚有待业务核对，保留原文进度、用不含金额的M元N件标签，不声称确认了报价公式。

原/pages/cart新增20个状态：15个通用活动快照＋5个换购状态。通过原“状态”菜单查看，不创建新购物车页面，不把同一商品复制进多个活动中累计结算。快照中的参与商品选择仍沿用原页面变量，活动进度保持设计预设；因此快照禁用结算，底栏仅展示原商品参考金额，优惠分摊、实时资格、券领取及选赠品面板尚未接入。普通默认购物车行为保留。

用户后续排版调整：活动楼层的卡内左右留白跟随普通商品组，两者商卡起点统一；楼层底部补9间隔，不再紧贴。showItems=false允许页面复用本楼层单独编排赠品区或失效区，不渲染空的在售卡片。穷举页顺序为换购后接赠品与满赠，再普通商卡及其他活动，失效区独立放在最后。

## 5562:20222指定穷举（替代之前的拼接顺序）

页面仅按该画板展示：全场活动组合（赠品券、全场返券、换购候选与附属品、全场满赠）、满折商品组、满赠商品组、换购商品组、五种常规商卡状态及附属赠品、三行限量赠品、失效区。M元N件/组合随心配/满减/第N件等仍为组件能力，不再混入该画板的页面穷举。inset=flush取消额外卡内留白，separators=false匹配同卡无分割线；普通页面默认值不受该配置影响。expiredDisplay=recommendations复用商品图片/Price/Tag/Icon，增加两行相似商品和一行找相似，总数按原稿6、展示3，查看全部为未接回调的静态提示。

## 2026-11-12同步

以fucM4mOhsEJgHxHLEqcnhd 8259:98462最新组件集为准：两行配送、compact数量输入、赠品券/盲盒/免费菜、失效套餐内容区摘要以及新版活动条已同步。组件目录的figma-*示例对应真实源节点；去除已从源集合删除的普通品多行失效示例，火锅多行有效改为8420:34936。保留旧调用兼容，不另增购物车页面或促销状态菜单。结算底栏组合CartGiftBar；费用与权益仍由业务传入。

## 最新购物车页面顺序与悬浮操作

按Figma fucM4mOhsEJgHxHLEqcnhd 8436:26705接入新页面。CartSettleBar可开启floatingActions并声明feedbackPress/feedbackClose；默认不影响其他页面。Primary内容区增加primary-scroll-content标识供同设备回顶定位，不改变已有滚动锁定。CartItemGroup支持rowGifts多件附属赠品；flush为无额外四周内层留白。没有实际反馈去向时入口纯展示，不绑定空toast或伪造提交成功。

## 2026-11-13 新失效区

当前页面更新以Figma fucM4mOhsEJgHxHLEqcnhd 8510:115782为准：失效区标题6件，默认展示2行（一行相似推荐、一行找相似）；查看全部展开6件，收起恢复2行。recommendations分支改为完整复用CartProductCard业务组件；总高252px，卡片上内边距9px、标题下9px、商品行93px、底部查看全部32px。clearExpired报告真实总数，页面清空后隐藏整个失效区。关闭推荐保留失效商品，回调只关闭推荐内容。

源页面8436:26705另含8510:115150一键替换商卡，位于总价换购之后、单品买赠之前；失效区位于单品买赠之后、猜你喜欢之前。穷举状态直接展示，未新增状态菜单。页面一键替换仅更新本地展示价格、单位与有效状态；不声称已经提交真实购物车。找相似和更多相似保留事件，业务未接入时静态展示，不假装跳转。

绿卡领菜活动标签（Figma fucM4mOhsEJgHxHLEqcnhd 8436:26667／8437:38938）使用会员主色color.member.default＋反色文字，不使用品牌绿。源稿#178931与系统会员主色#218F47有差异，按项目规则优先系统会员语义色，其他促销红标签不变。

## 2026-11-13 购物车联动

当前cart页面通过interactiveCart开启共享会话。原有商品卡/赠品卡由内部会话适配器注册，互不覆盖其他楼层选择；sessionAdded用于在同一购物车列表展示当前会话新增商品，同款同价同单位再次加购累加原行（报价不同保留独立行）。失效及未达资格行不计结算，赠品可勾选但不重复收取商品金额。空购物车加购后隐藏空态插画，切我常买再返回不会凭空载入穷举商品。
