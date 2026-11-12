# 疯抢限时秒杀楼层

## 组件状态：draft

Figma qnVwwUMzep6qH9JTRcfC4m 4110:30628，2026-11-12 补充稿。属于 blocks：组合标题、横滑商品列表、倒计时和活动横幅，供页面配置直接引用。刘家园审核后才能转 stable；须验收夜间营销素材、真实数据接入与全库门禁。

## 使用规则

使用新版 FrenzyProductCard、FrenzyCountdown，不修改首页 TodayFrenzy。商品数据由 products 传入，横向滚动露出下一项。事件 productPress、buyPress 可选，商品事件回传 index，不嵌套按钮；没有绑定动作则保持静态展示。倒计时只显示业务传入的剩余毫秒数，不在组件中请求接口或自行计时。模块内加购反馈由业务回传；示例不伪造下单成功。

本次 Figma 子节点读取连续超时：已核对模块结构及整板参考图，但活动配图未能下载。banner 为可选素材入口，未传时不画替代配图；此项补齐前继续保持 draft。
