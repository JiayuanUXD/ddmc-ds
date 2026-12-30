# DingdongFeatures 叮咚特色组件

> 设计来源：Figma AJikPirZmrpaP59L6Gqhnn 22716:25478（前景图 bar）/ `22716:25520`（心智 tab）

## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 契约与实现载荷一致性：Track 3 正在规范 `onTilePress` 事件载荷声明；
- 资产清理：已清理未引用的废弃本地资产（`icon-notice.svg`）；
- 证据：此前逐行核对的记录见历史报告；
- 转为 stable 的条件：完成事件载荷一致性校验，归档完整变体与状态截图基准。

## 对照表

| 功能点 / 结构 | ddmc-ds 重构实现（`DingdongFeatures.tsx`） | 差异与重构理由 |
|-------------|------------------------------------------|---------------|
| 标题栏与 Logo | 尺寸提取为 `vars.dingdongFeatures.logo*` 组件 tokens | 消除硬编码 |
| 活动入口按钮 | `vars.dingdongFeatures.activityButton*` 组件 tokens，规范化无障碍原生 button | 消除硬编码，提升 a11y 标准 |
| 磁贴排版 | `vars.dingdongFeatures.tileLabelText` 专用字族与字重规范 | 精准对齐品牌装饰性字体 |
| 磁贴样式 | `vars.dingdongFeatures.tileWidth` 与 `cardGradient` tokens | 规范化样式并消除硬编码 |
| 回调签名 | 单一对象规范入参：`onTilePress?: (payload: { label: string }) => void` | 遵循单一对象参数契约与 `on*Press` 命名规范 |

## 全圆角统一（2026-10-19）

搜索按钮、活动入口按钮或规格切换器的圆角组件变量引用 `radius.full`。保留非选中项及普通内容容器的原圆角。

## 频道入口

品牌标题可绑定 onTitlePress；特色瓷片通过 onSelect（{ key }）发出选择。首页将两种入口接入品质之爱频道。

组件预览分别展示单个特色瓷片、品牌标题及活动入口。整排瓷片、横滑与点击跳转在首页页面预览中展示。
