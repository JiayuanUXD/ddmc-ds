# 模块标题（ModuleTitle）调用规则

> Figma node: `10145:19273`

## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 键盘测试缺口：需在 `titles.test.tsx` 补充 Tab 聚焦与 Enter 激活交互测试；
- 转为 stable 的条件：补齐键盘测试，归档测试证据，并通过全量视觉回归审查。

## 用这个组件的条件
首页各功能区块的艺术字标题，使用 SVG 字形图片渲染，视觉上比普通文字更具品牌感。

## 不用这个组件的条件
- 推荐流居中分隔标题 → 用 `DividerTitle`（`分隔标题`）
- 普通页面顶部导航标题 → 用 `NavBar`（`标题栏`）
- 业务线普通文本标题 → 直接写文字或用楼层标题

## 变体与属性
- `variant`：变体选择，目前支持 `today-frenzy`（今日疯抢）
- `onPress`：点击回调事件，遵循单对象入参规范 `{ variant: ModuleTitleVariant }`

## ddds 对照表

基准：`~/App/ddds/src/components/模块标题/模块标题.tsx`（参考实例：`10145:19273`）

| 属性 / 元素 | ddds 取值（文件:行） | 新设计变量 / 实现 | 解析值 | 是否一致 |
|---|---|---|---|---|
| 今日疯抢容器尺寸 | `width: 60, height: 22` (模块标题.tsx:21) | `vars.moduleTitle.frenzyWidth` / `vars.moduleTitle.frenzyHeight` | 60px × 22px | 一致 |
| 字形「今」定位与尺寸 | `left: 0, top: 4, width: 13.885, height: 13.931` (模块标题.tsx:28-32) | `0` / `vars.moduleTitle.frenzyCharJin*` | left: 0, top: 4px, 13.885×13.931px | 一致 |
| 字形「日」定位与尺寸 | `left: 16.55, top: 4.31, width: 11.344, height: 13.625` (模块标题.tsx:40-44) | `vars.moduleTitle.frenzyCharRi*` | left: 16.55px, top: 4.31px, 11.344×13.625px | 一致 |
| 字形「疯」定位与尺寸 | `left: 30.56, top: 4, width: 13.901, height: 13.931` (模块标题.tsx:52-56) | `vars.moduleTitle.frenzyCharFeng*` | left: 30.56px, top: 4px, 13.901×13.931px | 一致 |
| 字形「抢」定位与尺寸 | `left: 45.87, top: 4, width: 13.962, height: 13.931` (模块标题.tsx:64-68) | `vars.moduleTitle.frenzyCharQiang*` | left: 45.87px, top: 4px, 13.962×13.931px | 一致 |
| 火焰装饰定位与尺寸 | `left: 35.93, top: 8.53, width: 6.787, height: 9.032, rotate(-11.31deg)` (模块标题.tsx:76-81) | `vars.moduleTitle.frenzyFlame*` / `rotate(-11.31deg)` | left: 35.93px, top: 8.53px, 6.787×9.032px, rotate(-11.31deg) | 一致 |

## 示例

```tsx
<ModuleTitle variant="today-frenzy" />
```
