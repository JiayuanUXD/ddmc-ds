# PromoGatherHeader 满减凑单会场页头

## 什么时候用

满减/满折凑单会场顶部模块，支持收起态（单行分类滚动 + 综合/价格/时效筛选）与展开态（全部分类三列选择面板）两种形态切换。搭配 `SecondaryTemplate`（`header: "none"`，`statusBarTheme: "dark"`）使用。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 以为点分类、排序后列表会自己切 → 只发 `categorySelect`（`{ id }`）、`sortChange`（`{ sort }`，取值 `default`、`price`、`delivery`），选中态由页面改 `activeCategoryId`（默认 `all`）、`activeSort`（默认 `default`）
- 分类展开/收起 → 楼层只发 `expandToggle`，展开状态由页面改 `categoriesExpanded`（默认 `false`）
- 不传 `promoTag`、`promoText` → 默认显示「满折」「满3件立享8折，还差1件」，凑单进度要页面传真实文案；购物车角标用 `cartBadge`（Badge 数据形状）

## 组件状态：draft

本楼层为 App 全链路页面第 3 批新增的草稿态楼层（出处：`Figma AJikPirZmrpaP59L6Gqhnn 25723:193261` 与 `25723:193474`）。待设计负责人验收后转为 `stable`。

## 优惠券页面组合

用于新增的 `coupon-gather` 页面。可选 `coupon` 通过 CouponCard 展示，传入时替代原促销条及分类栏；`couponProgress` 由页面提供。无 `coupon` 时保留原促销凑单结构。排序仍通过 `sortChange` 上报，由页面写回 `activeSort`。

保持 draft。正式截图基准须在 Apple 芯片 Mac 上生成并逐张检查；本机浏览器检查不替代正式验收。

凑单页将页头楼层放在secondary骨架header插槽；导航和筛选吸顶，券卡及用券进度随content滚动收起，购物车入口在顶部导航。

## 两种入口（2026-12-11 核对）

- 优惠券入口：`Figma usBvCSYldbv2uJ3lINQbgm 5214:41718、5214:41876、5214:41968、5214:42007`。白底搜索行、绿色搜索框描边、券上边距6px。券卡用 CouponCard 的 `gather` 场景，最小高度85px；常规进度粉底、会员进度金底。`couponUnavailable` 表达时段不符，保留正常券色，进度变红色提示并触发 `detailsPress` 打开完整规则。过期券置灰、显示失效戳并移除进度条。
- 购物车促销入口：`Figma usBvCSYldbv2uJ3lINQbgm 5663:63057、5544:95993、5662:61577`。不传券卡，使用促销标签、差额、倒计时、可选赠品条与分类栏；`promotionExpired` 置灰原活动信息，保留赠品并显示「活动已结束」。原始赠品背景SVG不重绘。

两种页面均将页头放在header插槽，搜索、分类和筛选吸顶，券卡或促销说明随商品滚动收起；设计稿没有底部操作按钮，仅使用顶部购物车入口，不放 PromoGatherFooter。配合库内compact状态栏。排序和分类均通过原有事件上报，由页面回写。

## 券卡滚动收起（2026-12-11修订）

优惠券入口的搜索与筛选保持固定，券卡随真实滚动距离移出；收起距离取券卡实际高度，滚动区同步保留流内补偿，避免商品跳动。到顶部恢复券卡。收起后标签位于购物车右侧，点击可回到券卡；时段不可用时显示「不可用券」，32px高、胶囊、9px内边距、11号加粗，搜索框缩至232px。Figma usBvCSYldbv2uJ3lINQbgm 5214:29500、5214:29503、5214:29511。

分类选中用type-header-12，未选type-standard-12。倒计时仅数字或完整时分秒为红色加粗，前后缀常规灰；数字使用tabular-nums稳定宽度。大于3天不显示倒计时，1–3天显示剩N天，不足24小时用仅剩HH:mm:ss，结束后保留原活动说明。Figma 5663:62971。

促销示例补齐满减金额、满减件数、满折、M件N元、满赠组合，分别使用金额/件数差额单位。参考Figma 5324:53044、5324:53045、5324:53071、5324:53097、5324:53123。

## 滚动标签横向推出（2026-12-11）

购物车入口同样按促销说明与赠品条的实际高度收起，右上展示当前活动标签，结束时为「活动结束」。点击标签返回说明区域。分类、筛选保留在搜索下方。活动结束标签参考Figma usBvCSYldbv2uJ3lINQbgm 5659:59106。

两个入口共用GatherSummary：持续挂载的标签容器按内容实测宽度由零展开，标签由右向左推出，搜索框与购物车同步平移，回到顶部反向收回。复用motion.duration.normal和motion.easing的既有变量；减少动态效果偏好时直接切换。收回期间aria-hidden/inert，且移除操作回调，避免隐藏焦点。
