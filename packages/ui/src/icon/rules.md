# Icon 使用规则

> 图标库路径：`src/icon/svg/`，共 199 个图标，每个图标 4 个尺寸（12/16/24/32）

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

## 常见误用

- 内联 SVG（`<svg><path/></svg>`）：维护困难，无法批量换色，禁止使用
- 引入 react-icons/heroicons 等第三方图标库：风格与设计系统不一致
- `<img src="xxx.svg">` 绕过 `<Icon>`：无法继承 CSS `color`
- `style={{ color: '#00B740' }}` 写死颜色：改用 `className="icon-brand"`

## 可替代组件

无。所有图标场景必须使用 `<Icon>`，不存在合法替代方案。
