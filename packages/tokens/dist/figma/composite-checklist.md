# Figma 复合类型清单

由 `pnpm tokens:build` 自动生成，请勿手改。

文字样式、投影、渐变是「组合类型」设计变量：取值是多个字段打包在一起的结构化数据，Figma 变量（Color/Number/String/Boolean）装不下，对应到 Figma 里其实是「文本样式」「效果样式」，回写插件不会自动创建——请按下表在 Figma 里手工创建或核对。「暂定」为「是」表示这个取值还没有经过正式普查确认，后续可能调整。

## 文字样式（125 个）

| 中文名 | 取值 | Figma 路径 | 暂定 |
|---|---|---|---|
| 加购栏·AI 入口提示条文字 | 500 9px/10px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | add-to-cart-bar/ai-badge-text | 是 |
| 徽标·文字样式-大 | 500 11px/14px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | badge/label-text-large | 是 |
| 徽标·文字样式-小 | 500 10px/12px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | badge/label-text-small | 是 |
| 按钮·文字·中号 | 500 12px/14px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | button/label-md | 是 |
| 分类页头部·「全部」文字 | 500 12px/14px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | category-header/all-text | 是 |
| 分类页头部·一级分类名称文字 | 500 11px/14px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | category-header/label-text | 是 |
| 分类页主视图·二级分类选中文字 | 500 12px/14px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | category-view/sidebar-active-text | 是 |
| 绿卡会员·角条文字 | 500 12px/14px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | checkout-member-card/badge-label | 是 |
| 价格明细·小计金额 | 700 22px/20px DdmcSans, 'PingFang SC', sans-serif | checkout-price-detail/subtotal-amount | 是 |
| 优惠券卡片·金额溢出中档文字 | 700 32px/44px DdmcSans, 'PingFang SC', sans-serif | coupon-card/amount-text-medium | 是 |
| 优惠券卡片·按钮文字 | 500 12px/14px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | coupon-card/button-text | 是 |
| 优惠券卡片·剩余提示文字 | 500 11px/14px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | coupon-card/hint-text | 是 |
| 优惠券·提单可叠加角标字 | 400 9px/10px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | coupon-card/stackable-corner-text | 是 |
| 弹窗·按钮文字 | 400 16px/24px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | dialog/button-text | 是 |
| 弹窗·按钮文字（强调） | 600 16px/24px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | dialog/button-text-strong | 是 |
| 弹窗·正文（无标题强调态） | 500 16px/22px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | dialog/description-strong | 是 |
| 叮咚特色·活动入口按钮文字 | 400 11px/11px "FZLanTingYuanS-M-GB", "PingFang SC", -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif | dingdong-features/activity-button-text | 是 |
| 叮咚特色·功能磁贴文案 | 900 12px/14px "Source Han Serif CN", "Noto Serif CJK SC", serif | dingdong-features/tile-label-text | 是 |
| 分隔标题·紧凑·标题文字 | 400 16px/18px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | divider-title/compact-title-text | 是 |
| 分隔标题·标题文字 | 400 16px/22px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | divider-title/title-text | 是 |
| 新版疯抢倒计时·数字文字 | 510 10px/12px SF Pro, -apple-system, BlinkMacSystemFont, sans-serif | frenzy-countdown/digit-text | 是 |
| 疯抢价标签·抢角标文字 | 500 11px/14px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | frenzy-price-tag/badge-text | 是 |
| 疯抢商卡·频道角标文字 | 400 10px/10px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | frenzy-product-card/channel-text | 是 |
| 首页优惠券弹窗·自定义标题 | 500 32px/36px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | home-coupon-modal/custom-title | 是 |
| 首页优惠券弹窗·标题 | 600 28px/34px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | home-coupon-modal/title | 是 |
| 首屏信息区·关联规格胶囊文字 | 400 13px/16px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | home-hero-info/spec-chip-text | 是 |
| 配料标识·认证文字 | 600 12px/13px Roboto, sans-serif | ingredient-badge/text | 是 |
| 营养成分·标题文字 | 600 16px/18px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | ingredient-nutrition/title-text | 是 |
| 键盘·功能键文字（长文案） | 400 16px/16px -apple-system, 'SF Pro Text', 'Helvetica Neue', sans-serif，字间距 -0.32px | keyboard/fn-label-long | 是 |
| 键盘·功能键文字（短文案） | 400 13px/13px -apple-system, 'SF Pro Text', 'Helvetica Neue', sans-serif，字间距 -0.078px | keyboard/fn-label-short | 是 |
| 键盘·小写字母键文字 | 400 26px/26px -apple-system, 'SF Pro Display', 'Helvetica Neue', sans-serif，字间距 0.364px | keyboard/letter-lower | 是 |
| 键盘·大写字母键文字 | 400 22px/22px -apple-system, 'SF Pro Display', 'Helvetica Neue', sans-serif，字间距 0.35px | keyboard/letter-upper | 是 |
| 定位·地址文字 | 500 15px/16px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | location-bar/address-text | 是 |
| 定位·站点文字 | 400 13px/14px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | location-bar/site-text | 是 |
| 定位·福利中心印章文字排版 | 700 6.5px/6.5px "Source Han Serif CN", "Noto Serif CJK SC", serif，字间距 -0.5px | location-bar/welfare-stamp-text | 是 |
| 会员角标·年限数字 | 700 9px/8px DdmcSans, 'PingFang SC', sans-serif，字间距 0.63px | member-badge/number-text | 是 |
| 会员角标·年限单位 | 600 8px/8px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif，字间距 0.56px | member-badge/unit-text | 是 |
| NoticeBar·CTA 按钮文案 | 500 12px/14px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | notice-bar/action-text | 是 |
| NoticeBar·文案 | 400 12px/18px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | notice-bar/text | 是 |
| 小哥面板·安心配送头部说明文字 | 400 13px/18px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | order-rider-panel/safety-text-font | 是 |
| 专题商品价格 | 700 15px/14px DdmcSans, 'PingFang SC', sans-serif | payment-campaign-card/product-price-text | 是 |
| 专题商品货币符号 | 700 11px/12px DdmcSans, 'PingFang SC', sans-serif | payment-campaign-card/product-symbol-text | 是 |
| 专题商品标题 | 400 13px/14px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | payment-campaign-card/product-title-text | 是 |
| 专题商品单位 | 400 11px/12px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | payment-campaign-card/product-unit-text | 是 |
| 翻牌标题·Semibold | 600 18px/25px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | payment-flip-reward/title-text | 是 |
| 自提码数字·Medium | 500 36px/44px DdmcSans, 'PingFang SC', sans-serif | payment-result-header/pickup-number-text | 是 |
| 价格文字标签·文字风格文案 | 500 11px/14px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | price-text-tag/label-text | 是 |
| 价格·紧凑划线价文字 | 400 10px/10px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | price/compact-origin-text | 是 |
| 价格·紧凑预估参考价文字 | 500 10px/10px DdmcSans, 'PingFang SC', sans-serif | price/compact-reference-text | 是 |
| 价格·紧凑次要价格文字 | 700 10px/10px DdmcSans, 'PingFang SC', sans-serif | price/compact-secondary-text | 是 |
| 价格·商详前置标签款符号与小数 | 700 16px/20px DdmcSans, 'PingFang SC', sans-serif | price/detail-emphasis-part-text | 是 |
| 价格·商详预估参考价文字 | 500 16px/18px DdmcSans, 'PingFang SC', sans-serif | price/detail-reference-text | 是 |
| 价格·购物车预估文案文字 | 500 11px/18px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | price/estimate-label-cart-text | 是 |
| 购物车结算金额符号 | 700 11px/14px DdmcSans, 'PingFang SC', sans-serif | price/settle-symbol-text | 是 |
| 购物车结算金额数字 | 700 18px/20px DdmcSans, 'PingFang SC', sans-serif | price/settle-text | 是 |
| 商品卡片·图片缩略角标文字 | 600 6.5px/6.55px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | product-card/image-badge-mini-text | 是 |
| 商品卡片·图片角标文字 | 700 13px/17.39px DdmcSans, 'PingFang SC', sans-serif，字间距 -0.13px | product-card/image-badge-text-style | 是 |
| 商品卡片·榜单角标单字 | 500 11px/11px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | product-card/rank-badge-char-text | 是 |
| 商品图标签·文字样式 | 500 10px/10px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | product-image-tag/text | 是 |
| 首屏信息区·真诚卡文案 | 400 14px/22px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | product-summary/sincerity-card-text | 是 |
| 个人中心头部·立即开通文字样式 | 500 12px/17.39px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | profile-header/action-text | 是 |
| 个人中心头部·会员状态文字样式 | 500 12px/17.39px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | profile-header/status-text | 是 |
| 个人中心头部·子卡价格说明字样式 | 400 13px/18px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | profile-header/subcard-price-unit | 是 |
| 个人中心头部·子卡标题文字样式 | 600 14px/20px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | profile-header/subcard-title | 是 |
| 个人中心头部·会员年限数字样式 | 700 11px/16px DdmcSans, 'PingFang SC', sans-serif | profile-header/years-number-text | 是 |
| 个人中心头部·会员年限单位样式 | 700 10px/14px DdmcSans, 'PingFang SC', sans-serif | profile-header/years-unit-text | 是 |
| 订单栏·跟踪卡状态文字样式 | 500 12px/14px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | profile-order-belt/tracking-status-text | 是 |
| 优惠活动·活动文案 | 400 13px/18px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | promo-activities/item-text | 是 |
| 品质之爱·状态栏时间字 | 600 15px/21px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | quality-channel-header/status-time-text | 是 |
| 品控溯源·标题文字 | 700 13px/18px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif，字间距 0.6px | quality-traceability/title-text | 是 |
| 评价区·好评率标签 | 600 12px/18px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | review-area/rate-label-text | 是 |
| 评价区·好评率数值 | 500 13px/18px DdmcSans, 'PingFang SC', sans-serif | review-area/rate-value-text | 是 |
| 榜单 · 说明 | 500 12px/12px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | search-ranking-card/subtitle-text | 是 |
| 榜单 · 标题 | 600 19px/19px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | search-ranking-card/title-text | 是 |
| 榜单 · 类型 | 600 11px/11px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | search-ranking-card/type-text | 是 |
| 灵魂菜谱·封面艺术字 | 600 24px/28px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | soul-recipe/cover-text | 是 |
| 状态栏·时间文字 | 600 17px/22px SF Pro Text, -apple-system, BlinkMacSystemFont, sans-serif，字间距 -0.41px | status-bar/time-text | 是 |
| 超市页头·副标题文字 | 400 15px/21px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | supermarket-header/subtitle-text | 是 |
| 选项卡 · 大字未选中 | 400 18px/22px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | tabs/large-text | 是 |
| 文字·header·10 | 500 10px/12px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/header/10 | 是 |
| 文字·header·11 | 500 11px/14px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/header/11 | 是 |
| 文字·header·12 | 500 12px/14px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/header/12 | 是 |
| 文字·header·14 | 500 14px/16px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/header/14 | 是 |
| 文字·header·16 | 500 16px/18px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/header/16 | 是 |
| 文字·header·18 | 500 18px/22px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/header/18 | 是 |
| 文字·header·20 | 500 20px/24px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/header/20 | 是 |
| 文字·header·24 | 500 24px/28px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/header/24 | 是 |
| 文字·header·28 | 500 28px/34px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/header/28 | 是 |
| 文字·header·32 | 500 32px/36px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/header/32 | 是 |
| 文字·paragraph·10 | 400 10px/12px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/paragraph/10 | 是 |
| 文字·paragraph·11 | 400 11px/16px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/paragraph/11 | 是 |
| 文字·paragraph·12 | 400 12px/16px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/paragraph/12 | 是 |
| 文字·paragraph·14 | 400 14px/18px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/paragraph/14 | 是 |
| 文字·paragraph·14·宽松行高 | 400 14px/22px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/paragraph/14-loose | 是 |
| 文字·paragraph·16 | 400 16px/22px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/paragraph/16 | 是 |
| 文字·paragraph·18 | 400 18px/26px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/paragraph/18 | 是 |
| 文字·paragraph·20 | 400 20px/28px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/paragraph/20 | 是 |
| 文字·paragraph·24 | 400 24px/34px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/paragraph/24 | 是 |
| 文字·price·10 | 700 10px/12px DdmcSans, 'PingFang SC', sans-serif | text/price/10 | 是 |
| 文字·price·12 | 700 12px/14px DdmcSans, 'PingFang SC', sans-serif | text/price/12 | 是 |
| 文字·price·12-medium | 500 12px/14px DdmcSans, 'PingFang SC', sans-serif | text/price/12-medium | 是 |
| 文字·price·14 | 700 14px/16px DdmcSans, 'PingFang SC', sans-serif | text/price/14 | 是 |
| 文字·price·14-tight | 700 14px/14px DdmcSans, 'PingFang SC', sans-serif | text/price/14-tight | 是 |
| 文字·price·16 | 700 16px/18px DdmcSans, 'PingFang SC', sans-serif | text/price/16 | 是 |
| 文字·price·20 | 700 20px/20px DdmcSans, 'PingFang SC', sans-serif | text/price/20 | 是 |
| 文字·price·24 | 700 24px/28px DdmcSans, 'PingFang SC', sans-serif | text/price/24 | 是 |
| 文字·price·28 | 700 28px/36px DdmcSans, 'PingFang SC', sans-serif | text/price/28 | 是 |
| 文字·price·36 | 700 36px/44px DdmcSans, 'PingFang SC', sans-serif | text/price/36 | 是 |
| 文字·standard·9 | 400 9px/10px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/standard/9 | 是 |
| 文字·standard·10 | 400 10px/12px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/standard/10 | 是 |
| 文字·standard·11 | 400 11px/14px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/standard/11 | 是 |
| 文字·standard·12 | 400 12px/14px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/standard/12 | 是 |
| 文字·standard·12-tight | 400 12px/12px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/standard/12-tight | 是 |
| 文字·standard·14 | 400 14px/16px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/standard/14 | 是 |
| 文字·standard·16 | 400 16px/18px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/standard/16 | 是 |
| 文字·standard·20 | 400 20px/24px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/standard/20 | 是 |
| 文字·standard·24 | 400 24px/28px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/standard/24 | 是 |
| 文字·strike·10 | 400 10px/10px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/strike/10 | 是 |
| 文字·strike·12 | 400 12px/14px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | text/strike/12 | 是 |
| 标题前标签·文字·大 | 500 12px/14px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | title-tag/text-lg | 是 |
| 标题前标签·文字·小 | 500 10px/11px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | title-tag/text-sm | 是 |
| 轻提示·文字 | 400 14px/18px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | toast/text | 是 |
| 今日疯抢·倒计时数字 | 500 11px/12px DdmcSans, 'PingFang SC', sans-serif | today-frenzy/countdown-digit-text | 是 |
| 今日疯抢·倒计时冒号 | 700 11px/11px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | today-frenzy/countdown-separator-text | 是 |
| 今日疯抢·场次文字 | 500 12px/12px PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif | today-frenzy/session-text | 是 |

## 投影（13 个）

| 中文名 | 取值 | Figma 路径 | 暂定 |
|---|---|---|---|
| 按钮 · 搜索榜单内高光 | 0px 0px 1px 0px #FDF4E4 | button/ranking-inset-shadow | 是 |
| 分类页主视图·二级分类选中行阴影 | -1px 5px 14px -14px rgba(0,0,0,0.38) | category-view/sidebar-active-shadow | 是 |
| 提单地址·选中页签阴影 | 0px 0px 28px 0px rgba(0,0,0,0.06) | checkout-address-delivery/tab-shadow | 是 |
| 优惠券·多张叠层阴影 | 0px 1px 2px 0px rgba(0,0,0,0.08) | coupon-card/stack-shadow | 是 |
| 叮咚特色·活动入口按钮投影 | 0px 1px 4px 0px rgba(0,0,0,0.3) | dingdong-features/activity-button-shadow | 是 |
| 商品卡片·图片角标投影 | 0px 0px 0.5px 0px rgba(39,95,237,0.5) | product-card/image-badge-shadow | 是 |
| 搜索发现 · 榜单原稿内阴影 | 0px 0px 10px 0px #eaefff | search-content/ranking-inset-shadow | 是 |
| 阴影·1级 | 0px 2px 8px 0px rgba(0,0,0,0.08) | shadow/level-1 | 是 |
| 阴影·2级 | 0px 6px 24px 0px rgba(0,0,0,0.10) | shadow/level-2 | 是 |
| 阴影·3级 | 0px 10px 40px 0px rgba(0,0,0,0.12) | shadow/level-3 | 是 |
| 阴影·4级 | 0px 24px 128px 0px rgba(0,0,0,0.14) | shadow/level-4 | 是 |
| 灵魂菜谱·封面艺术字投影 | 0px 2px 0px 0px #C14500 | soul-recipe/cover-text-shadow | 是 |
| 灵魂菜谱·引语投影 | 0px 0px 4px 0px rgba(0,0,0,0.3) | soul-recipe/quote-text-shadow | 是 |

## 渐变（81 个）

| 中文名 | 取值 | Figma 路径 | 暂定 |
|---|---|---|---|
| 按钮·危险色渐变底 | linear-gradient(90deg, #FF3133 0%, #EC1212 100%) | button/danger-gradient-bg | 是 |
| 会员栏开卡礼渐变 | linear-gradient(96deg, #D9F6E7 0%, #C7F8DB 100%) | cart-benefit-card/benefit-gradient | 是 |
| 会员栏浅色渐变 | linear-gradient(78.164deg, #FFFFFF 48.869%, #F4FFF8 100%) | cart-benefit-card/benefit-light-gradient | 是 |
| 开卡礼装饰·gift-gold-gradient | linear-gradient(199.711deg, #FFF1D8 15.338%, #F6DEB3 70.043%) | cart-benefit-card/gift-gold-gradient | 是 |
| 开卡礼装饰·gift-hot-gradient | linear-gradient(180deg, #FF5D3E 0%, #F92800 100%) | cart-benefit-card/gift-hot-gradient | 是 |
| 开卡礼装饰·gift-label-gradient | linear-gradient(294.562deg, rgba(255,238,198,0.85) 0%, rgba(254,247,231,0.85) 100%) | cart-benefit-card/gift-label-gradient | 是 |
| 新人免配渐变 | linear-gradient(96deg, #FFF6EE 0%, #FFF0ED 100%) | cart-benefit-card/newcomer-gradient | 是 |
| 换购·图片标题底渐变 | linear-gradient(180deg, rgba(248, 248, 248, 0.45) 0%, #FFFFFF 100%) | cart-exchange/caption-gradient | 是 |
| 分类页头部·背景渐变 | linear-gradient(153deg, #E1FCEC 0%, #FFE9ED 102%) | category-header/bg-gradient | 是 |
| 绿卡会员·卡片底色 | linear-gradient(103.31deg, #F9FFFA 0%, #EFFFF1 50.2%) | checkout-member-card/bg | 是 |
| 优惠券·最优惠角标渐变 | linear-gradient(154.726deg, #FF8D8E 12.274%, #FF3133 93.019%) | coupon-card/best-offer-bg | 是 |
| 优惠券·本单最优折角渐变 | linear-gradient(90deg, #FF332C 0%, #FF175C 100%) | coupon-card/checkout-best-offer-bg | 是 |
| 优惠券卡片·去使用/立即领取按钮背景渐变 | linear-gradient(-70.14deg, #FF0D01 0%, #FFA439 110.95%) | coupon-card/cta-bg | 是 |
| 优惠券卡片·立即膨胀按钮背景渐变 | linear-gradient(-70.66deg, #FF3133 0%, #FFA439 100%) | coupon-card/expand-bg | 是 |
| 优惠券卡片·会员券左侧背景渐变 | linear-gradient(-1.07deg, #FFF4D9 9.6%, #FFFAED 63.5%) | coupon-card/member-bg | 是 |
| 优惠券卡片·会员券按钮背景渐变 | linear-gradient(92.53deg, #FFECBE 0.79%, #F1CE7C 99.18%) | coupon-card/member-button-bg | 是 |
| 优惠券卡片·普通券左侧背景渐变 | linear-gradient(-0.91deg, #FFEDED 9.6%, #FFF0F0 63.5%) | coupon-card/regular-bg | 是 |
| 叮咚特色·活动入口按钮底色渐变 | linear-gradient(90deg, rgba(255,49,51,0.9) 0%, rgba(236,18,18,0.9) 100%) | dingdong-features/activity-button-gradient | 是 |
| 叮咚特色·卡片浅灰渐变底 | linear-gradient(180deg, #F5F5F5 0%, #FDFDFD 100%) | dingdong-features/card-gradient | 是 |
| 疯抢翻牌入口·按钮渐变 | linear-gradient(211.187242deg, #FF8B4A 7.1429%, #FF2E2E 93.862%) | frenzy-chrome/button-bg | 是 |
| 疯抢价标签·抢角标底色渐变 | linear-gradient(90deg, #FF8080 0%, #FF3133 100%) | frenzy-price-tag/badge-gradient | 是 |
| 疯抢商卡·秒杀信息底色渐变 | linear-gradient(180deg, rgba(255,255,255,0.5) 0%, #FFFFFF 28.736%) | frenzy-product-card/compact-info-gradient | 是 |
| 疯抢商卡·列表价格底渐变 | linear-gradient(91.545deg, #FF3133 0%, #FF6030 100%) | frenzy-product-card/list-price-gradient | 是 |
| 疯抢会场·默认会场连续渐变 | linear-gradient(180deg, #E71113 40.536%, #FFEBEB 71.161%) | frenzy-section/page-background | 是 |
| 疯抢弹窗标题底部渐变 | linear-gradient(0deg, #01B0FF 0%, rgba(1,165,255,0) 93.878%) | frenzy-section/panel-header-fade | 是 |
| 疯抢弹窗标题遮盖渐变 | linear-gradient(90deg, #00A7FF 0%, #0096FF 56.712%, #00A7FF 100%) | frenzy-section/panel-header-wash | 是 |
| 疯抢模块·省心价暖色叠层 | linear-gradient(219.129493deg, #FFF8EF 5.0576%, rgba(255,255,255,0) 68.323%) | frenzy-section/warm-wash | 是 |
| 疯抢模块·省心价渐变 | linear-gradient(180deg, #FFEFEC 0%, #FFFFFF 100%) | frenzy-section/wash | 是 |
| 渐变·品牌 | linear-gradient(90deg, #24D64E 0%, #2DBA59 100%) | gradient/brand | 是 |
| 渐变·会员金 | linear-gradient(90deg, #FFE4A1 0%, #E9BF5D 100%) | gradient/member-gold | 是 |
| 渐变·会员绿 | linear-gradient(90deg, #128840 0%, #128840 100%) | gradient/member-green | 是 |
| 渐变·会员绿·深 | linear-gradient(90deg, #075A57 0%, #071919 100%) | gradient/member-green-deep | 是 |
| 渐变·促销橙 | linear-gradient(90deg, #FF9633 0%, #FF7A00 100%) | gradient/promo-orange | 是 |
| 渐变·促销红 | linear-gradient(90deg, #FF5758 0%, #EF3D3E 100%) | gradient/promo-red | 是 |
| 渐变·促销红·强 | linear-gradient(90deg, #FF5F5F 0%, #FF3333 100%) | gradient/promo-red-strong | 是 |
| 渐变·促销黄 | linear-gradient(90deg, #FFC745 0%, #FFB51C 100%) | gradient/promo-yellow | 是 |
| 绿卡会员·膨胀券背景 | linear-gradient(160deg, #FF6A43 0%, #FF7254 50%, #FFDFAB 100%) | green-card-benefits/boost | 是 |
| 绿卡会员·特权卡背景 | linear-gradient(145deg, #0B6C67 0%, #197F54 50%, #16872E 100%) | green-card-benefits/privilege | 是 |
| 绿卡会员·通用券底色 | linear-gradient(130deg, #FFF7DC 0%, #FFE7A7 50%, #FFD980 100%) | green-card-benefits/voucher | 是 |
| 绿卡会员·页头背景 | linear-gradient(170deg, #0D4641 0%, #073C3A 50%, #094541 100%) | green-card-header/backdrop | 是 |
| 绿卡会员·权益入口圆底 | linear-gradient(120deg, #FFEDBE 0%, #FFE3A0 50%, #F5D282 100%) | green-card-header/badge-bg | 是 |
| 绿卡会员·会员卡背景 | linear-gradient(145deg, #05504E 0%, #0F7142 50%, #16832E 100%) | green-card-header/card | 是 |
| 首页优惠券弹窗·常规背景 | linear-gradient(177.09deg, #FF5758 27.64%, #F43644 92.27%) | home-coupon-modal/background | 是 |
| 首页优惠券弹窗·叠加背景 | linear-gradient(249.04deg, #EE0A3B 9.11%, rgba(239, 61, 62, 0) 63.1%) | home-coupon-modal/background-overlay | 是 |
| 首页优惠券弹窗·首券按钮 | linear-gradient(90deg, #FFF3DF 0%, #FFF3DF 100%) | home-coupon-modal/highlight-button | 是 |
| 首页优惠券弹窗·皮肤二背景 | linear-gradient(180deg, #FFECE9 0%, #FFB8B0 100%) | home-coupon-modal/skin-two-background | 是 |
| 金刚位·楼层背景渐变 | linear-gradient(180deg, #FFFFFF 0%, #F5F5F5 100%) | icon-grid/block-bg-gradient | 是 |
| 营养成分·右侧遮罩渐变 | linear-gradient(270deg, #FAFAFC 0%, rgba(250,250,252,0) 100%) | ingredient-nutrition/right-fade-gradient | 是 |
| 新品页头·主推信息区渐变 | linear-gradient(180deg, #FFFFFF 31%, #DBFFB7 100%) | new-arrivals-header/hero-body-bg | 是 |
| 提单页商品泳道·温层标签底色 | linear-gradient(109.22deg, #3F72F2 0%, #265BE1 100%) | order-item-corridor/temperature-tag-gradient | 是 |
| 订单商品项·小贴士左块底色 | linear-gradient(152.64deg, #FFF4E4 0%, #FCE8DB 100%) | order-item/tip-label-bg | 是 |
| 一级页·首页头图遮罩 | linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.12) 28%, rgba(0,0,0,0) 55%) | primary-template/hero-mask | 是 |
| 商品卡片·疯抢专享价底色渐变 | linear-gradient(221.6deg, #FF6031 15.98%, #FF2E2E 92.52%) | product-card/frenzy-price-gradient | 是 |
| 商品卡片·绿卡返现底色渐变 | linear-gradient(-43.36deg, #0C6C4E 0%, #179849 54.73%) | product-card/green-cashback-gradient | 是 |
| 商品卡片·图片蓝色角标渐变 | linear-gradient(164deg, #3F72F2 18%, #265BE1 96%) | product-card/image-badge-gradient-blue | 是 |
| 商品卡片·图片绿色角标渐变 | linear-gradient(105deg, #01784C 2%, #015F42 86%) | product-card/image-badge-gradient-green | 是 |
| 商品主图区·底部压暗渐变 | linear-gradient(176.21deg, rgba(0,41,27,0.6) 13.12%, rgba(0,41,27,0) 33.97%) | product-main-image/dim-gradient-bottom | 是 |
| 商品主图区·顶部压暗渐变 | linear-gradient(178.04deg, rgba(0,41,27,0) 69.41%, rgba(0,41,27,0.4) 84.12%) | product-main-image/dim-gradient-top | 是 |
| 个人中心头部·立即开通按钮渐变 | linear-gradient(93deg, #FFECBE 0%, #F1CE7C 100%) | profile-header/action-bg | 是 |
| 个人中心头部·子卡底部绿色渐变 | linear-gradient(180deg, rgba(254,255,228,0) 82%, rgba(205,255,207,0.8) 100%) | profile-header/subcard-bg | 是 |
| 促销栏·膨胀标签底色渐变 | linear-gradient(180deg, #FFEFC8 0%, #FFE19E 100%) | promo-bar/surge-bg | 是 |
| 促销栏·TOP 标签底色渐变 | linear-gradient(180deg, #ECDEC8 0%, #BD9C72 55%, #BD9C72 100%) | promo-bar/top-tag-bg | 是 |
| 品质之爱·未选主题渐变 | linear-gradient(141.62636deg, #FFF6BF 8.1942%, #FFFCEA 46.957%, #D1FFCF 99.804%) | quality-channel-header/topic-bg | 是 |
| 品控溯源·卡片浅绿底色 | linear-gradient(-88.62deg, #ECFEF3 31.842%, #D9F9E5 101.68%) | quality-traceability/card-bg-gradient-2 | 是 |
| 品控溯源·标题深绿底色 | linear-gradient(90deg, #007B40 0%, #00924C 100%) | quality-traceability/title-gradient-base | 是 |
| 评价区·评价卡渐隐底色 | linear-gradient(180deg, #FAFAFC 20%, rgba(250,250,252,0) 100%) | review-area/review-card-fade-gradient | 是 |
| 搜索发现 · 榜单原稿背景渐变 | linear-gradient(90deg, #feeee1 0%, #fff4eb 50.521%, #fce4d6 100%) | search-content/ranking-background | 是 |
| 搜索发现 · 榜单原稿装饰渐变 | linear-gradient(179.69844682848793deg, rgba(153, 250, 185, 0.2) 0.85458%, rgba(255, 255, 255, 0.2) 103.9%) | search-content/ranking-ribbon-background | 是 |
| 搜索头部 · 浅色活动业务渐变 | linear-gradient(9.542662281459172deg, #FFF1EB 15.301%, #FFEDF2 28.962%, #FFEDF2 40.521%, #FFDDE5 78.559%, #FFBFC9 89.814%) | search-header/campaign-gradient | 是 |
| 搜索头部 · 夜间深色头图业务渐变 | linear-gradient(90deg, #FC4B2A 0%, #EE0509 100%) | search-header/red-gradient | 是 |
| 搜索促销 · bundle-bg | linear-gradient(180deg, #EBFAEF 0%, #DEFAE7 100%) | search-promotion-card/bundle-bg | 是 |
| 搜索促销 · exchange-bg | linear-gradient(180deg, #FFEEF0 0%, #FFE6E7 100%) | search-promotion-card/exchange-bg | 是 |
| 榜单 · 列表操作渐变 | linear-gradient(161.2882621249deg, #E6D7BE 0%, #BD9B70 56.075%, #BC9F79 100%) | search-ranking-card/action-bg | 是 |
| 榜单 · 标题衬底 | linear-gradient(90deg, #FDD2BC 0%, #D3B692 100%) | search-ranking-card/title-underline | 是 |
| 二级页·渐变页头背景 | linear-gradient(180deg, #00B740 62%, #F5F5F5 98%) | secondary-template/header-backdrop | 是 |
| 二级页·沉浸式页头压暗渐变 | linear-gradient(180deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0) 100%) | secondary-template/header-scrim | 是 |
| 灵魂菜谱·封面底部压暗渐变 | linear-gradient(180deg, rgba(0,0,0,0) 50%, rgba(0,0,0,0.3) 100%) | soul-recipe/cover-dim-gradient | 是 |
| 灵魂菜谱·灵魂食材条渐变底 | linear-gradient(80.56deg, rgba(0,0,0,0.58) 0.24%, rgba(0,0,0,0.05) 99.6%) | soul-recipe/ingredient-bar-gradient | 是 |
| 标题前标签·新品渐变 | linear-gradient(90deg, #9DFF4C 0%, #CBF529 100%) | title-tag/gradient/new | 是 |
| 今日疯抢·倒计时数字框底色 | linear-gradient(90deg, #FF7A7A 6%, #FF3133 100%) | today-frenzy/countdown-digit-bg | 是 |
| 今日疯抢·模块顶部粉色渐隐 | linear-gradient(180deg, #FFD8D8 6%, rgba(255,255,255,0) 27%) | today-frenzy/module-bg-fade | 是 |
