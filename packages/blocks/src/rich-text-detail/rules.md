# 图文详情（RichTextDetail）使用规则

参考：Figma AJikPirZmrpaP59L6Gqhnn 25708:143256。


## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 底层组件依赖：依赖的 ProductInfoList 处于 draft 状态；
- 转为 stable 的条件：底层 ProductInfoList 转正后，补充超长图文断网加载容错测试与归档证据。

## 什么时候用

商品详情页底部核心信息楼层，承载商品规格参数详情列表（品牌、产地、保质期、储藏方法等）以及通栏堆叠的商品宣传图文长图。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- `rows` 传空数组、某行 `values` 传空数组 → 不合法（至少 1 项）
- `detailImages` 默认 `[]`；点详情长图发 `imagePress`（`{ index, url }`）
- `title` 不传默认「详情」

## Props 与期望的 mock 路径

| Prop | 类型 | mock 路径 | 说明 |
|------|------|------|------|
| `title` | `string`（默认 `'详情'`） | `detail.title` | 参数列表标题 |
| `rows` | `ProductInfoRow[]`（必填，至少 1 项） | `detail.rows` | 参数行列表 |
| `detailImages` | `string[]`（默认 `[]`） | `detail.images` | 详情长图 URL 列表 |

`ProductInfoRow` 形状：
| 字段 | 类型 | 说明 |
|------|------|------|
| `name` | `string` | 参数项名称，如 "规格"、"保质期" |
| `values` | `ProductInfoValue[]` | 参数值列表 |

`ProductInfoValue` 形状：
| 字段 | 类型 | 说明 |
|------|------|------|
| `text` | `string` | 参数主文案，如 "7天" |
| `remark` | `string`（可选） | 行内补充文案，如 "时间以实物为准" |
| `description` | `string`（可选） | 块级备注文案，如 "具体产地以包装为准" |

## 事件

| 事件 | 载荷 | 说明 |
|------|------|------|
| `imagePress` | `{ index: number, url: string }` | 点击某张详情图触发大图查看 |

## 实现说明

| 部位 | 本仓库实现 | 说明 |
|---|---|---|
| 商品信息列表 | 复用 `@ddmc-ds/biz` 的 `<ProductInfoList />` | 业务组件下沉复用 |
| 查看大图事件 | 英文事件名 `imagePress`，载荷 `{ index, url }` | 单一对象载荷、英文命名 |
| 间距与圆角 | `vars.space['9']`、`vars.radius['12']` | 走设计变量 |
| 图片点击 | 补充 `role`、`tabIndex`、`onKeyDown`、`alt` | 键盘可用、有可访问名称 |
