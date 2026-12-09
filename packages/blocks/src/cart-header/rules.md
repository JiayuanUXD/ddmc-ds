# 购物车头部提示（CartHeader）设计与实现规范

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；(d) 等由接手 T4 同日按新增的测试更新；接手 T8 加实时差额后更新；只写仓库里能核实的内容）：
- (a) API：符合。事件 `sitePress`（`{ siteName }`）、`addMorePress`（`{ neededAmount }`）；接手 T8（T7 评审 Minor 1：「还差 10.5 元」写死、与实时合计矛盾）新增可选 `items`/`quantities`/`checkedIds`（与 CartSettleBar 同形），传了就按整数分算当前金额 = Σ 已选售价 × 数量、差额 = 门槛 − 当前金额，文案「还差 X 元免配送费」/「已免配送费」；`currentAmount`、`notice` 改为可选（不传时同样由组件算出文案），旧变体不变；免配送费门槛 39 元是示例值；
- (b) 视觉证据：历史对照表（`docs/superpowers/reports/2026-09-29-phase4-5-evidence/`） §4.3 共 6 行（一致 4、偏差 2），`verify-table.mjs` 0 失败（接手 T14 建表，证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/`；整修 A 复跑 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/`）。接手整修 A 改正：站点名与「配送至：…」同样式12/14 #4D4D4D，满减文案与「去凑单」12/14/400；计算样式用例 `packages/blocks/test/browser/restore.test.tsx`「建议修复 6」。历史对照表记录的另两条偏差没有处理：满减条底版式不同（实现是浅绿独立横条）、送达时效 11 vs 12（≤ 2px，按主会话裁定不处理）。旧表（复验收逐行核对 `docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/ra-logs/table-verify.txt` 判为不符的行）已整篇替换；
- (c) 示例：契约变体 3 个（default、free、computed），示例 3 个（`cart-header.demos.tsx:7`、`:25`、`:42`），一一对应；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:87`、`:88`（`sitePress` `{ siteName: '叮咚长宁站' }`、`addMorePress` `{ neededAmount: 10.5 }`），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`，聚焦后按 Enter）两组逐条执行，断言恰好发出一次、载荷符合契约（接手 T4）；computed 变体「去凑单」`{ neededAmount: 21.2 }`（同文件 `:260`，接手 T8）；真实页面——`packages/page/test/browser/cart-page.test.tsx:133`、`:144`（默认「还差 1.30 元免配送费」，c1 加一后「已免配送费」且没有「去凑单」，取消勾选 c2 后「还差 21.20 元免配送费」，接手 T8）；
- 转为 stable 的条件：对照表已逐行重做（接手 T14，见 (b)），表里「偏差」行由设计负责人认可或修复。

## 什么时候用

购物车页顶部的站点配送时效提示和满额免运费进度栏，购物车页 `content` 里的第一个楼层，排在所有商品分组之前。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- `showBenefit`、`showShippingNotice` 想隐藏却不写 → 不传也显示（代码按「不等于 false」判断），隐藏必须写 `false`；会员权益卡还要有 `benefit` 数据才出现
- `stickyNavigation` 单独打开 → 要同时传 `navigation` 才生效，并且只在页面滚动时启用
- 同时传 `currentAmount` 和 `items` → `currentAmount` 不起作用，金额按 `checkedIds` 里的商品和 `quantities` 算（缺省按 1 件）；两个都不传按 0 算

## 1. 结构与排版
- 顶部展示当前站点名称与配送时效说明，支持点击切换/查看站点。
- 下方胶囊容器提供免运费门槛进度，提示还需凑单金额，未满足时展示「去凑单」快捷入口。
- 页面里把 `items` 绑定为与 CartItemGroup/CartSettleBar 相同的商品 mock，`quantities`/`checkedIds` 绑定同一组页面变量（购物车页是 `cartQuantities`/`cartCheckedIds`），差额随加减数量、勾选实时变化。

## 2. 变量约束
- 容器背景使用 `vars.color.bg.card` 与 `vars.color.bg.brandSubtle`。
- 文本使用语义化排版类：站点名 `type-standard-12 text-secondary`、满减文案 `type-standard-12 text-primary`、「去凑单」`type-standard-12 text-brand`（接手整修 A）、补充说明 `type-standard-11 text-secondary`。
- 尺寸与间距均使用 `vars.space` 系列变量，严格禁止硬编码。

showShippingNotice可隐藏免配送费提示条，默认显示；购物车页面当前关闭以聚焦换购。

transparentBackground=true时去掉头部白底，让页面骨架提供的原始购物车顶部背景透出；不传时保持白底。只改变头部背景，不改变导航、会员条、免配送费提示的显隐规则。

stickyNavigation在页面启用时监听最近的实际滚动容器，通过ScrollHeader测量展开/单行导航高度，将楼层外壳吸附、仅保留一行CartNavigation compact。展开高度仍保留在原文档流中，避免折叠改高度导致商品跳动；回到顶部恢复地址与会员条；折叠时展开区域inert/aria-hidden，不产生重复可聚焦入口。监听和ResizeObserver卸载时清理。样例中不默认绑定全局window滚动。带新导航时采用9像素顶部/区域间隔，隐藏运费条时取消会员条下方额外底内边距，由下一楼层9像素上间隔承接。

吸附白底：折叠状态同时将同设备骨架的primary-status-bar切为卡片底色，与单行导航连成一块白底；回顶/卸载恢复原背景，保留初始渐变。不改全局状态栏，也不把渐变背景永久移除。

最新吸附间距：按用户指示取消单行导航的顶部9像素留白和44像素最小高度，导航内容紧接状态栏下沿，左右与底部留白保持原变量；折叠阈值仍按实际高度测量，不写死。
