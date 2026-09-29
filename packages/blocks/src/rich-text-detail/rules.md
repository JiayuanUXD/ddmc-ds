# 图文详情（RichTextDetail）使用规则

参考：ddds `src/blocks/图文详情/index.tsx`（Figma 25708:143256）。


## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 底层组件依赖：依赖的 ProductInfoList 处于 draft 状态；
- 转为 stable 的条件：底层 ProductInfoList 转正后，补充超长图文断网加载容错测试与归档证据。

## 什么时候用

商品详情页底部核心信息楼层，承载商品规格参数详情列表（品牌、产地、保质期、储藏方法等）以及通栏堆叠的商品宣传图文长图。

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

## 与 ddds 实现对比表

| ddds 源码位置（src/blocks/图文详情/index.tsx） | ddds 原实现 | ddmc-ds 新实现 | 差异与决策理由 |
|---------------------------------------------|------------|----------------|--------------|
| 第 3 行 `import { 商品信息列表 }` | ddds 独立私有组件 | 复用 `@ddmc-ds/biz` 的 `<ProductInfoList />` | 业务组件下沉复用 |
| 第 17 行 `events: ['查看大图']` | 中文事件名与 `{ index }` | 规范化英文事件名 `imagePress`，载荷包含 `{ index, url }` | 遵循单一对象载荷原则与英文命名规范 |
| 第 19 行 `marginTop: 9, borderRadius: 12` | 内联硬编码 `9`、`12` | `vars.space['9']`、`vars.radius['12']` | 严格消除硬编码 |
| 第 22 行 `<img role="button" onClick={...}>` | 无键盘无障碍支持 | 补充 `role`, `tabIndex`, `onKeyDown`, `alt` 可访问性标记 | 无障碍体验对齐设计体系标准 |
