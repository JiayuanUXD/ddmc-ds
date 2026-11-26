# 购物车赠品卡片

## 组件状态：draft

2026-11-12已读取Figma fucM4mOhsEJgHxHLEqcnhd 8318:73810的最新赠品变体及活动楼层。完整业务接入、夜间和截图基准尚待验收，未转稳定。

## 组件组合

compact为40图的限量葱蒜赠品，activity为全场/总价赠品、赠品券、盲盒和免费菜，selection保留既有75图选择面板。activity全部引用基础ProductImage、SelectButtonOption、Tag、Icon、OptionalPressable及Price，不复制另一套商品图与失效蒙层；普通活动赠品60图，免费菜75图，固定xN件数由业务提供。

## 状态与数据

库存available、资格eligible、是否选中checked、是否允许选择selectable相互独立。自动获赠可设置selectable=false，但不改变图片的有效状态；无库存或未达资格时禁止勾选。活动赠品price默认0，新稿全场/总价赠品明确展示8.9/12.8参考价时由业务传入，不参与普通商品结算计算。kind区分gift/coupon/blind-box/free-vegetable；免费菜隐藏赠品标签，盲盒独立展示qualificationText、expiryText和抢光了状态；soldOutSummary组合已赠完缩略图与种类说明。

## 事件

onCheckChange({checked})和onSummaryPress可选；不传回调只展示，不伪造领取/购买结果。示例中的选择仅修改本地状态；实际资格、报价、库存和领取动作由调用方负责。

## 图片与取值

活动、券、盲盒原图分别直接取自8384:143755、8420:34873、8428:29749；多种赠完缩略图来自8372:143681。图片仅做仓库要求的尺寸/格式压缩，不重绘。60图居中cover与原稿217.16%图片裁切一致；新版冰鲜完整SVG来自商卡内I8428:29752;8318:73770，不重复叠文字。基础商品图失效蒙层为独立75%变量，不借用按钮禁用40%。深色仍待验收。

2026-11-13复核8372:143681：赠完摘要使用现有基础Icon的Down 2无竖杆展开角标，不用带竖杆Down箭头。

活动赠品的配送标签位1/2与CartProductCard共用DeliveryInfo及delivery-schema：支持delivery、deliveryPromise并传入当前checked，已勾选/未勾选文案按Figma fucM4mOhsEJgHxHLEqcnhd 8296:38381、8296:38392切换。legacy deliveryText仅作纯文字兼容，不根据文字猜配送类型。
