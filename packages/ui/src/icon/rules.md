# Icon 使用规则

> 图标库路径：`src/icon/svg/`，共 211 个图标；通用图标有 4 个尺寸（12/16/24/32）；Cart 另提供 Figma 原生 11/14px，Sheet Close 为抽屉专用 24px 原始素材

## 什么时候用

**所有需要图标的场景必须使用 `<Icon>` 组件，无例外。**

## 什么时候不用（禁止）

- 禁止内联 SVG（`<svg><path .../></svg>`）
- 禁止引入 react-icons、heroicons 等第三方图标库
- 禁止 `import xxx from './icon.svg'` 或 `<img src="xxx.svg">` 绕过组件

例外（使用前必须先查 `IconName` 联合类型确认图标不存在）：

- 图标库中确实没有匹配的图标——按「组件使用流程」询问是否需要新增
- 需要多色/渐变等 `currentColor` 无法表达的复杂效果

## 参数

| 参数 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `name` | `IconName` | 必填 | 图标名，与 `src/icon/svg/<IconName>/` 目录一一对应 |
| `size` | `12 \| 16 \| 24 \| 32` | `24` | 尺寸 |
| `className` | `string` | — | 设计变量颜色工具类，如 `icon-primary`；不传则继承父元素 `color`（`currentColor`） |

**没有 `color` 参数**：图标内部的颜色已经统一替换为 `currentColor`，颜色只能通过 `className` 传入 `@ddmc-ds/tokens` 提供的颜色工具类（`icon-primary`、`icon-secondary`、`icon-tertiary`、`icon-brand`、`icon-inverse` 等）来设置，禁止用 `style={{ color: '#xxx' }}` 写死颜色。

**只有十六进制颜色会被替换为 `currentColor`**：`Icon` 组件加载 SVG 时只把 `fill="#xxx"`/`stroke="#xxx"` 这类十六进制颜色替换成 `currentColor`（`toCurrentColor`，按正则匹配），不处理具名颜色（如 `fill="white"`、`stroke="white"`）。这是有意为之，不是遗漏：`like`/`Dislike`/`like-filled`/`Dislike-filled` 等图标内部用 `white` 画高光/镂空细节（图标自身设计的一部分，不随外部 `className` 变色），如果连具名颜色也换成 `currentColor`，这些高光会被外部颜色覆盖掉，破坏图标本身的视觉设计。新增图标时如果源文件里出现具名颜色，先确认它是不是这类"图标自带的固定细节"，是的话保留原样，不需要改成十六进制再指望它被替换。

## 暗黑模式

单色图标走 `currentColor`，颜色来自 `icon-*`/`text-*` 工具类背后的语义颜色，暗黑模式下跟着变（例如 `icon-primary` 夜间是 `#F9F9F9`，
与夜间稿里图标的描边同色），不需要另做夜间版（组件暗黑模式 D3）。

换成 `currentColor` 之后仍写死、又看得见的颜色，夜间不会跟着变。全部图标的已提供尺寸里只有两处（`test/icon-dark.test.tsx` 逐个扫描、钉住名单）：

| 图标 | 写死的颜色 | 处理 |
|---|---|---|
| `like-filled`、`Dislike-filled`（12/16/24/32） | 大拇指中间那道 `white` 描边 | Figma 暗黑模式文件里没有这两个图标的夜间版；组件里没有用到它们。保留原样，列进治理项 `tokens.darkDerived` 等设计负责人定（用在深色底上时白线会很显眼，用在浅色字的 `icon-primary` 上时白线几乎看不出） |

不算在内的两种：`<mask>` 里定义遮罩形状用的 `white`（只决定遮罩范围，不画出来）；`like`、`Dislike` 里只有填充、围不出面积的那段 `white` 线段（画不出任何像素）。

## 尺寸怎么选

| 使用场景 | size |
|---------|------|
| 导航栏、底部 Tab、主要操作图标 | `24` |
| 列表行内、标签旁 | `16` |
| 极小空间 | `12` |
| 大图标展示 | `32` |

## 示例

```tsx
import { Icon } from '@ddmc-ds/ui'

// 基础用法（继承父元素颜色）
<Icon name="Cart" size={24} />

// 指定颜色：通过 className 传入设计变量工具类
<Icon name="Search" size={16} className="icon-brand" />

// 继承父元素颜色
<span className="text-secondary">
  <Icon name="Location" size={16} />
</span>
```

## 未知图标

`name` 不在 `IconName` 联合类型内时 TypeScript 会直接报错；如果运行时传入了类型系统之外的值（如从接口数据拼出的字符串），组件会渲染一个同尺寸的占位元素（不塌陷布局），并在开发模式下 `console.warn`。

## 易看错的图标名：`Сalculator 1`、`Сalculator 2`

这两个图标名的首字母是**西里尔字母 `С`（U+0421）**，不是拉丁字母 `C`（U+0043），肉眼几乎分不出来。这是 Figma 组件库（`An7YbG0EWIpL2ha3r1Wd0B`「Icons」页，组件集 `1083:21828`、`1083:21827`）里图层名本身的笔误，代码为了与 Figma 保持 1:1 原样保留。

- 不要手敲这两个名字：键盘打出来的是拉丁 `C`，与 `IconName` 对不上，TypeScript 会报 TS2820，而它提示的 “Did you mean” 看起来和你敲的一模一样（绕过类型检查时只会渲染占位元素）。用编辑器对 `IconName` 的自动补全，或从 `names.ts` 复制。
- 在文档站图标库里搜 `calc` 搜不到它们，要搜 `alculator`。
- 设计负责人在 Figma 里改成拉丁 `C` 之后，代码再跟着改：重命名 `svg/` 下这两个目录，跑 `pnpm --filter @ddmc-ds/ui gen:icons`，并删掉本节。只改代码、不改 Figma 会破坏 1:1。

## 常见误用

- 内联 SVG（`<svg><path/></svg>`）：维护困难，无法批量换色，禁止使用
- 引入 react-icons/heroicons 等第三方图标库：风格与设计系统不一致
- `<img src="xxx.svg">` 绕过 `<Icon>`：无法继承 CSS `color`
- `style={{ color: '#00B740' }}` 写死颜色：改用 `className="icon-brand"`

## 可替代组件

无。所有图标场景必须使用 `<Icon>`，不存在合法替代方案。

## 内部扩展点（不对页面/业务代码开放）

`registerIconSvgs`（`@ddmc-ds/ui/icon-registry` 深路径）与 `loadAllSvgsRaw`（`@ddmc-ds/ui/icon-registry-all`
深路径）是文档站图标包拆分（阶段 3 任务 4）用的内部机制，**不在 `@ddmc-ds/ui` 公开入口导出，页面/业务代码不应该使用**：

- `Icon` 组件默认只加载库内 `raw-svgs.ts` 全量 glob 里的图标（库自身构建/开发/测试用）；`apps/export`
  的图标子集插件会把它换成只含本页用到图标的窄导入（导出构建用）；文档站的构建同样会把它换成
  「全部示例实际用到的图标」这个窄子集（文档站只打包用到的图标，不再连带整个图标库）。
- 唯一的调用方是文档站 Icon 组件页上的「全部图标」图库（`apps/docs/src/pages/components/IconGallery.tsx`，
  渲染在文档站外壳里，不在预览 iframe 里）：它要展示子集之外的图标，在**渲染图库之前**
  `await loadAllSvgsRaw()` 拿到全量图标内容，再调用 `registerIconSvgs(...)` 合并进外壳里 `Icon` 组件内部
  的查表——这是"渲染前把数据准备好"，不是"组件内部异步加载"：`Icon` 组件自己的渲染路径全程保持
  同步，没有 loading 态、不会有加载完成后图标"闪现"的效果。
- 组件预览 iframe（`preview.html`，包括 Icon 自己的示例预览）**不注册**全量图标：预览入口不能有任何按需加载
  （`apps/docs/src/main-preview.tsx` 顶部注释写明原因，`apps/docs/test/preview-entry.test.ts` 在构建产物里守着），
  Icon 的示例只用子集里的图标。
- 新增别的调用方（尤其是任何页面/业务组件代码，或文档站的预览入口）需要先在设计负责人处确认，不是默认允许的用法。

## 组件状态：draft

视觉尚未整体与设计稿逐项核对：207 个图标里，绝大多数是阶段 1 批量导入的 SVG（没有逐个
核对几何路径），只有个别族在后续任务里被单独重新推导过——如
`Minuses`（task-6，「加减号」）、`Checks`（task-7，「选择按钮」）、
`TriangleUp`/`TriangleDown`（task-12）、`Shift`/`Shift filled`/`Backspace`（task-13a，
「键盘」）。按 task-14-rulings.md 裁决 5「absence of evidence means draft」，这种"少数族逐个
核对、多数图标批量导入未核对"的现状不足以让整个 `Icon` 契约标 stable。**升级为 stable 需要**：
对批量导入的图标做一次抽样或全量的几何核对（至少覆盖高频使用的图标），并在报告里给出
覆盖范围。

Cart 的 11/14/16px 文件来自 2026-11-04 指定的加购 icon 设计，保留原始 SVG 尺寸；仅 Cart 的 white 填充与描边在渲染时转换为 currentColor，以支持各按钮状态，其它图标内部 white 高光保持原规则。

导购加减符号另提供 14px 原生尺寸（Pluses/Minuses），路径宽 10px、描边 2px、圆头；依据 2026-11-04 用户截图两倍像素测量。通过 Icon 渲染，不影响原有 12/16/24/32 文件。

Close filled仅提供Figma fucM4mOhsEJgHxHLEqcnhd 8451:89352实际提供的16px源SVG，灰底跟随currentColor、叉保留白色；用于反馈关闭，不补造12/24/32px。调用时显式size={16}。
## 商品搜索面性清除图标（2026-11-20）

用户在本会话明确要求商品搜索的清除按钮为面性。新增 circle-Close-filled（12/16/24/32），沿用库 circle-Close 的圆形占位和居中叉号，以填充圆形和透明镂空叉号实现；颜色继续由 currentColor 控制。此项是根据用户要求扩展的库图标，不宣称已核对新的 Figma 节点；原 circle-Close 线性版本保持原样。

Coupon Close 为首页优惠券弹窗原稿关闭图标（Figma usBvCSYldbv2uJ3lINQbgm 6233:8876），仅提供24档；原始SVG画布29.5×29.5含投影，在24px图标框内保留源画布，内部圆圈和短叉线不另画。
