# 评价区（ReviewArea）使用规则

参考：Figma AJikPirZmrpaP59L6Gqhnn 25708:143098。


## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 底层组件依赖：依赖的 MemberBadge 处于 draft 状态；
- 测试（接手 T4 修复轮 1）：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:160`–`:163`（`headerPress`、`tagPress` `{ tag: '分量足' }`、`reviewPress` `{ nickname: '叮咚优质买家' }`、`like` `{ nickname: '叮咚优质买家' }`），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`，聚焦后按 Enter）两组逐条执行，断言恰好发出一次、载荷符合契约；
- 点赞冒泡缺陷（接手 T4 修复轮 1 补用例时发现并修复）：点赞按钮嵌在精选评价卡（`role="button"`）里，原来点一次点赞会同时发出 `like` 与 `reviewPress`，聚焦点赞按 Enter 共发出 3 次——点赞回调里写的 `stopPropagation` 从来没执行过（`OptionalPressable` 调 `onPress` 时不传事件对象）。现在精选评价卡只处理落在卡片自己身上的激活（`index.tsx:83`、`:90`）：点击的目标最近的按钮语义祖先是卡片本身才发 `reviewPress`，Enter 只在焦点就在卡片上时发，点赞回调只发 `like`（`:232`）；上面 `:163` 的点击与键盘两条用例钉住「点赞只发一次 `like`」；没绑 `like`、只绑 `reviewPress`（商详真实配置，`content/pages/product-detail/page.json` 的 `reviewArea`）时，点赞位置渲染成不可交互的 `<span>`，点它就是点卡片：恰好发一次 `reviewPress`、不发 `like`，由 `packages/blocks/test/browser/blocks.test.tsx:526` 的自定义 ctx 用例钉住（接手 T5，T4 复审 Minor-1）；
- 转为 stable 的条件：底层组件转正后，归档全量测试证据。原写的「补齐标签筛选交互测试」：本楼层不做筛选，点标签只发 `tagPress`（契约「点击评价标签」），它的点击与键盘用例已由上面 `:161` 补上；按标签筛选评价由页面接 `tagPress` 实现，不在本楼层。

## 什么时候用

商品详情页的商品评价展示楼层，位于商详首屏信息、促销栏之后，展示好评率、评价分类快捷标签与单条精选评价卡片。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- `reviewPress`、`like` 的载荷是 `{ nickname }`（用昵称区分评价，不是 id），昵称重复时页面区分不了
- 晒图 `images` 最多显示前 4 张；`stars` 范围 0–5
- `tags` 默认 `[]` → 评价分类标签行不渲染；`headerPress` 没有载荷，`tagPress` 载荷是 `{ tag }`

## Props 与期望的 mock 路径

| Prop | 类型 | mock 路径 | 说明 |
|------|------|------|------|
| `totalCount` | `string`（必填） | `review.totalCount` | 评价总数，如 "999+" 或 "128" |
| `positiveRate` | `string`（必填） | `review.positiveRate` | 近1个月好评率百分比，如 "99.8%" |
| `tags` | `ReviewTag[]`（默认 `[]`） | `review.tags` | 评价分类胶囊标签列表 |
| `review` | `ReviewItem`（必填） | `review.item` | 单条精选评价数据 |

`ReviewTag` 形状：
| 字段 | 类型 | 说明 |
|------|------|------|
| `label` | `string` | 标签文案，如 "新鲜脆嫩" |
| `count` | `string \| number` | 评价数量，如 128 |

`ReviewItem` 形状：
| 字段 | 类型 | 说明 |
|------|------|------|
| `avatar` | `string` | 用户头像 URL |
| `nickname` | `string` | 用户昵称 |
| `memberYears` | `string`（可选） | 会员年限，如 "3年"（渲染 MemberBadge） |
| `stars` | `number` | 星级（0-5） |
| `tags` | `{ label: string, style: 'green' \| 'orange' }[]` | 评价内小标签 |
| `content` | `string` | 评价正文，最多展示3行 |
| `images` | `string[]` | 晒图图片列表（最多展示前4张） |
| `date` | `string` | 评价日期，如 "2026-09-20" |
| `location` | `string`（可选） | 属地或地点，如 "上海" |
| `likes` | `number` | 点赞数 |

## 事件

| 事件 | 载荷 | 说明 |
|------|------|------|
| `headerPress` | 无 | 点击评价标题行查看全部评价 |
| `tagPress` | `{ tag: string }` | 点击分类标签筛选评价 |
| `reviewPress` | `{ nickname: string }` | 点击精选评价卡片查看详情 |
| `like` | `{ nickname: string }` | 点击点赞图标为评价点赞 |

## 实现说明

| 部位 | 本仓库实现 | 说明 |
|---|---|---|
| 评价卡底 | `vars.reviewArea.reviewCardFadeGradient` | 渐变登记为组件值 |
| 会员年限 | `@ddmc-ds/biz` 的 `<MemberBadge>` | 复用业务组件，不在楼层里重复实现 |
| 评价小标签 | 绿色用 `<Tag variant="basic" color="green" size="14">`，橙色用 `vars.reviewArea.orangeTagBg/Text` + `vars.text.standard['10']` | 色值与字号都走设计变量 |
| 标题行 | `OptionalPressable` + `vars.text.header['16']` + `vars.reviewArea.rate*` | 规范化事件与设计变量 |
| 评价标签 | `<Tag variant="basic" color="neutral" size="28" pill>` | 用 `@ddmc-ds/ui` 标签的英文枚举 |
| 星级展示 | `vars.reviewArea.starGap`、`vars.reviewArea.starEmptyOpacity` | 间距与未点亮透明度都变量化 |
| 正文 | `vars.text.paragraph['14Loose']`（14px/22px），3 行截断 | 语义化段落排版变量 |
| 点赞按钮 | `OptionalPressable` + `ctx.handler('like')`；不靠阻止冒泡，由外层精选评价卡只处理落在卡片自身的点击与 Enter（接手 T4 修复轮 1 更正：原写法的 `stopPropagation` 拿不到事件对象、从未执行，一次点赞同时发出 `reviewPress`，见「组件状态」） | 符合 P1-R11 交互规范；点赞只发 `like` |

## 触控热区

标题行视觉高约 18px，标签行视觉高 28px，两行之间只隔 `space.12`，标签行还有 `overflow-x-auto`。纵向扩到 44px 会互相抢走点击（CONVENTIONS §8.3/§8.4），所以这两行不挂 `hit-area-*`。点赞图标用 `hit-area-min`，命中盒 44×44。

## 已登记、尚未使用的设计变量

下面这条组件值登记在 `packages/tokens/src/component/review-area.json`，本楼层的标签没有用它，所以本页「设计变量」一节（只列实现真正用到的）里没有它。保留是因为最新代理普查（`governance/census/2026-09-26-proxy-5/`）里这个颜色只靠它精确命中，删掉设计变量覆盖率就会下降。2026-10-09 舍弃文档站「设计变量 · 组件值」页时整理（原来只有那个页面列得出它）。

| 设计变量 | 取值 | 出处 | 为什么保留 |
|---|---|---|---|
| `review-area.green-tag-bg` | `#E8F9EE` | 设计上下文「评价区域」标签的绿色底（节点 25708:143119）；若复用标签「基本·绿色」预设，与这个 Figma 精确值有细微差异 | 普查颜色 #E8F9EE（1 次）只靠它覆盖 |
