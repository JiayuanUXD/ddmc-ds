# 人工抽查：随机 20 个改动块（共 484 块，random.seed(20261010)），旧→新逐块读过

## packages/ui/src/nav-bar/rules.md
- 旧：**升级为 stable 需要**：(1) 补 ddds `标题栏` 属性级对照表；(2) 在
+ 新：**升级为 stable 需要**：(1) 补设计稿「标题栏」（Figma An7YbG0EWIpL2ha3r1Wd0B 4030:60946）属性级对照表；(2) 在

## packages/ui/src/layered-image.tsx
- 旧：  /** CSS `inset` 简写（1~4 段百分比/长度），与 ddds LayerImg 的 `inset` 参数同一种写法 */
+ 新：  /** CSS `inset` 简写（1~4 段百分比/长度），与设计稿分层图片的 `inset` 写法一致 */

## packages/ui/src/stepper/rules.md
- 旧：ddds 的减号/加号图标都是裸线条（一根横杠、一个十字），没有外框——大档按钮本身透明无边框，小档的边框属于外层分段格，不属于图标：`~/App/ddds/src/components/步进器/步进器.tsx:26,28` 的 `MINUS_PATH_20`/`MINUS_PATH_12`、`:27,29` 的 `PLUS_PATH_20`/`PLUS_PATH_12`，四条 path 画出来的都只是线条本身，没有任何外框/圆环。图标库里裸十字有现成的 `Pluses`；裸横杠原本没有对应资产，只有 `Minus`（自带圆角方框 + 横杠）和 `circle-Minus`（自带圆环 + 横杠
+ 新：设计稿的减号/加号图标都是裸线条（一根横杠、一个十字），没有外框——大档按钮本身透明无边框，小档的边框属于外层分段格，不属于图标：两档的减号、加号四条路径画出来的都只是线条本身，没有任何外框/圆环（Figma An7YbG0EWIpL2ha3r1Wd0B 10:56427）。图标库里裸十字有现成的 `Pluses`；裸横杠原本没有对应资产，只有 `Minus`（自带圆角方框 + 横杠）和 `circle-Minus`（自带圆环 + 横杠），两个都会在减号上多画一圈设计稿没有的外框。

## packages/ui/src/tab-bar/rules.md
- 旧：  ddds 本来就没有独立回调这件事的直接体现：不需要也不应该为它发明 `onCenterPress`，`commit(index)`
+ 新：  设计稿本来就没有独立回调这件事的直接体现：不需要也不应该为它发明 `onCenterPress`，`commit(index)`

## packages/ui/src/cell/Cell.tsx
- 旧：      // ddds Cell.tsx:60-66「按钮」分支：<按钮 尺寸="Medium" 类型="Primary">。这里直接复用 Button
+ 新：      // 「按钮」分支：Medium 尺寸、Primary 类型的按钮。这里直接复用 Button

## packages/ui/src/tab-bar/assets/layers.ts
- 旧：  /** 对应 ddds 每个图标外层容器是否 `overflow:hidden`——除"吃什么"以外都是 true（Part B 已核实：
- 旧：   * 「吃什么」的 Union 轮廓比 30×30 容器略大，ddds 故意不裁切） */
+ 新：  /** 对应设计稿每个图标外层容器是否 `overflow:hidden`——除"吃什么"以外都是 true（Part B 已核实：
+ 新：   * 「吃什么」的 Union 轮廓比 30×30 容器略大，设计稿故意不裁切） */

## packages/ui/src/tab-bar/tab-bar.demos.tsx
- 旧：    name: 'ddds-with-ai-slot',
- 旧：    label: 'ddds 5-tab 含 AI 广告位（fix round 1）',
+ 新：    name: 'with-ai-slot',
+ 新：    label: '5-tab 含 AI 广告位（fix round 1）',

## packages/ui/src/location-bar/location-bar.contract.ts
- 旧：      description: '必填；单行展示，超出宽度用省略号截断。Track C：移除了 ddds 示例默认值——不传会静默展示一个看起来真实的地址，掩盖调用方忘记传数据的问题',
+ 新：      description: '必填；单行展示，超出宽度用省略号截断。Track C：移除了示例默认值——不传会静默展示一个看起来真实的地址，掩盖调用方忘记传数据的问题',

## packages/ui/src/menu/rules.md
- 旧：## 决策：菜单宽度——自适应+上限，不复制 ddds 写死的 130px 快照
+ 新：## 决策：菜单宽度——自适应+上限，不复制 130px 的宽度快照

## packages/ui/src/notification/rules.md
- 旧：> ddds 参考：`~/App/ddds/src/components/Notification/`（Figma node `4131:63108`）
+ 新：> 设计参考：Figma An7YbG0EWIpL2ha3r1Wd0B 4131:63108

## packages/ui/src/menu/rules.md
- 旧：45° 三角，无法还原 ddds 这种更扁的三角形（14 宽 × 6 高），所以本组件选择 `clip-path` 而不是
+ 新：45° 三角，无法还原设计稿这种更扁的三角形（14 宽 × 6 高），所以本组件选择 `clip-path` 而不是

## packages/ui/src/notice-bar/NoticeBar.tsx
- 旧：// 共用同一档「浅色底」取值（isDark 为假时 ddds 固定用 #B3B3B3=color.text.disabled），只有 general
+ 新：// 共用同一档「浅色底」取值（浅色底时固定用 #B3B3B3=color.text.disabled），只有 general

## packages/ui/src/location-bar/assets/layers.ts
- 旧：/** "免费菜"印章文字的垂直位置：定位.tsx:87-88 `top:14.5`（水平方向 ddds 用 `left:50%` +
+ 新：/** "免费菜"印章文字的垂直位置：设计稿距顶 14.5（水平方向用 `left:50%` +

## packages/ui/src/status-bar/rules.md
- 旧：视觉尚未与 ddds 逐项核对：本组件源自阶段 1，阶段 1 没有产出属性级对照表（见
+ 新：视觉尚未与设计稿逐项核对：本组件源自阶段 1，阶段 1 没有产出属性级对照表（见

## packages/ui/src/image-viewer/rules.md
- 旧：图片查看器没有可比对的 ddds 或 Figma 证据（task-13b-report.md 的对照表逐项为「不存在」），视觉沿用 antd-mobile 默认并映射设计变量。按 task-14-rulings.md 裁决 5「没有证据即 draft」保持 draft（与 Pressable 同样不开例外）。交互、键盘（Escape、焦点进出）与示例覆盖均已满足；变成 stable 需要：取得商详「看大图」相关的 Figma 设计上下文并逐项核对。
+ 新：图片查看器没有可比对的 Figma 证据（task-13b-report.md 的对照表逐项为「不存在」），视觉沿用 antd-mobile 默认并映射设计变量。按 task-14-rulings.md 裁决 5「没有证据即 draft」保持 draft（与 Pressable 同样不开例外）。交互、键盘（Escape、焦点进出）与示例覆盖均已满足；变成 stable 需要：取得商详「看大图」相关的 Figma 设计上下文并逐项核对。

## packages/ui/src/image-viewer/rules.md
- 旧：`CenterPopup`/`Mask` 除了一个 ddds 不需要的入场动效之外没有提供任何有价值的能力）。
+ 新：`CenterPopup`/`Mask` 除了一个设计稿不需要的入场动效之外没有提供任何有价值的能力）。

## packages/ui/src/notice-bar/rules.md
- 旧：详细的 ddds 对照表（含 file:line）见 `task-9-report.md`。
+ 新：逐行对照记录见历史报告 `task-9-report.md`。

## packages/ui/src/tab-bar/rules.md
- 旧：| ddds 的"AI 广告位"（38×38 渐变圆+"Ai✦"文字，fix round 1） | 该项传 `variant: 'ai'`，不需要 `icon`，见「决策：AI 广告位」 |
+ 新：| 设计稿的"AI 广告位"（38×38 渐变圆+"Ai✦"文字，fix round 1） | 该项传 `variant: 'ai'`，不需要 `icon`，见「决策：AI 广告位」 |

## packages/ui/src/product-image-tag/rules.md
- 旧：| 属性 | ProductImageTag（ddds 字面量） | `Tag size="14"`（最接近的一档） |
+ 新：| 属性 | ProductImageTag（设计取值） | `Tag size="14"`（最接近的一档） |

## packages/ui/CONVENTIONS.md
- 旧：- (b) 视觉已经和 ddds 对照过，并留有证据；
+ 新：- (b) 视觉已经和设计稿对照过，并留有证据（此前的对照记录见历史报告）；

