# 接手 T9 截图基准变化（P5）

全部在 `packages/blocks/test/browser/__screenshots__/blocks.test.tsx/`，参考机型视口 390×844（layout.screen）。先不带 `-u` 跑，确认失败只来自下面这几张（`tdd/red-blocks-browser.log` 之后的那次全量运行里只有 profile 楼层的截图失败），再只对 `-t "profile-"` 更新。每张都打开看过。都是有意变化：「我的」页 5 个楼层按 ddds `src/dev/pages/我的.tsx` 重做。

| 基准图 | 变化 | 原因 |
|---|---|---|
| `profile-header-default` | 390×121 → 390×316，整张重画 | 原来是自创的「叮咚优质会员 + 绿卡 · 尊享8大特权 + 立即续费」浅绿卡；现在是 ddds 过期会员态：顶栏径向渐变（:182-189）、深色状态栏、头像 48 + 性别角标、昵称「豆芽儿」+ 灰色「18年」角标、账号行、设置与通知（角标 1）、会员卡 180 高（绿卡 logo、「已过期3天，累计已省¥8000.09」、金色「立即开通」、红色气泡「送20元无门槛券」、绿卡会员日/免费领菜/免配送费三张子卡）。头像是示例的占位图。之后行高改用已有变量（ddds 没写行高，按 Chromium 实测 normal 取值）又更新过一次，差 935 像素，子卡价格行与标题的垂直位置挪动不到 1px |
| `profile-header-black-gold`、`profile-header-regular` | 删除（`git rm`） | 两个变体按 Q4 取 A 删除（ddds 没有来源），示例与基准一起删 |
| `profile-order-belt-default` | 390×92 → 390×127 | 去掉 ddds 没有的「我的订单 / 全部订单」标题行；5 个入口改为 ddds 的待支付、待发货（角标 5）、待评价、售后/退款、我的订单（示例里图标是占位图，真实页面用 ddds 素材）；新增订单跟踪卡「分拣中」（:433-443）。高度变化来自跟踪卡 |
| `profile-order-belt-empty-badge` | 390×92 → 390×127 | 同上，入口不带角标 |
| `profile-service-grid-default` | 390×168 → 390×148 | 去掉 ddds 没有的「常用工具」标题与「3张可用」小字；4 列 8 项改为 ddds 的 5 列 2 行 10 项（示例图标是占位图），卡片内边距 9 1 15、行距 12 |
| `profile-ad-row-default` | 新增 390×84 | 新楼层 ProfileAdRow：5 个活动入口（示例图标是占位图）+ 18×3 两段式导航点（左绿右浅绿） |
| `profile-benefit-bar-default` | 新增 390×72 | 新楼层 ProfileBenefitBar：0 优惠券、0 福利·积分、0.00 余额·充值(元)，DdmcSans 20 粗体数字 |

真实页面的整体效果（不入库，只用于人工核对）：用 `renderRealPage('profile')` 截了一张 390×844 的整页图，楼层顺序、素材图标、会员卡与 ddds 我的.tsx 一致。
