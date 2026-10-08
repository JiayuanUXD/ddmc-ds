# 服务栏（ServiceBar）使用规则

参考：ddds `src/blocks/服务栏/index.tsx`（Figma 25708:143012）。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；只写仓库里能核实的内容）：
- (a) API：符合。事件 `press`（无载荷）；`services[].icon` 是英文键（scale/shield）；
- (b) 视觉证据：没有逐项对照表（`docs/superpowers/reports/` 下没有本组件的「属性｜ddds 文件:行｜设计变量｜解析值｜是否一致」表）；
- (c) 示例：契约变体 1 个（default），示例 1 个（`service-bar.demos.tsx:7`）；
- (d) 测试：点击——`packages/blocks/test/browser/blocks.test.tsx:322`（整卡 press）；另有卡片宽度用例 `:251`；点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:158`（`press`），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`，聚焦后按 Enter）两组逐条执行，断言恰好发出一次（接手 T4 修复轮 1）；
- 转为 stable 的条件：补逐项对照表。

## 什么时候用

商品详情页首屏的服务信息卡（配送/资质/服务三行），`content` 插槽第四个楼层，整卡可点击查看详情。

## Props 与期望的 mock 路径

全部路径以 `service.*` 为前缀（`service.json` 顶层即本楼层的字段，不再像 ddds 那样嵌一层"服务"）：

| Prop | 类型 | mock 路径 | 说明 |
|------|------|------|------|
| `deliveryLabel` | `string`（必填） | `service.deliveryLabel` | 配送行蓝色描边小标签，如"明日送达" |
| `deliveryText` | `string`（必填） | `service.deliveryText` | 配送行文案 |
| `qualifications` | `string[]`（默认 `[]`） | `service.qualifications` | 资质行标签文字列表，统一绿色对勾图标 |
| `services` | `{ label; icon: 'scale' \| 'shield' }[]`（默认 `[]`） | `service.services` | 服务行标签；`icon` 默认 `'shield'` |

## 事件

| 事件 | 载荷 | 说明 |
|------|------|------|
| `press` | 无 | 点击整卡（不是某一行），与 ddds 一致 |

## 决策：`services[]` 统一用对象形式，不做 ddds 的"字符串 = 保障图标"简写

ddds 的服务字段是 `z.union([z.string(), z.object({文字,图标})])`，字符串简写默认盾牌勾图标。新实现
统一用对象形式（`{ label, icon }`，`icon` 默认 `'shield'`），去掉联合类型简写，与 `PromoBar.coupons`
的处理方式一致。

## 决策：`icon` 用语义键（`scale`/`shield`），不直接传 `Icon` 的图标名

`scale` 映射到 `Icon name="Balance"`（图标库没有称重秤砣形状，语义最接近的是天平 Balance，与 ddds
一致）；`shield` 映射到 `Icon name="Shield 1"`（盾牌勾）。用语义键而不是直接暴露 `IconName`，
避免楼层的 mock 数据与图标库的具体图标名强耦合。

## 常见误用

- 把 `ServiceBar` 放进 `footer` 插槽 → 只放 `content`
- 期望资质/服务标签支持自定义图标 → 目前 `qualifications` 固定绿色对勾图标，`services` 只能选
  `scale`/`shield` 两种

## 示例

```tsx
import { blocks, demoBlockContext } from '@ddmc-ds/blocks'

blocks.ServiceBar.render(
  { deliveryLabel: '明日送达', deliveryText: '最快明日13:00-13:30送达', qualifications: ['食品安全检测报告'], services: [{ label: '坏果必退', icon: 'shield' }] },
  demoBlockContext('service-1'),
)
```
