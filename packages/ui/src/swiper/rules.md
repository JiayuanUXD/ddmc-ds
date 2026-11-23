# 轮播（Swiper）使用规则

> 设计参考：首页 Banner（Figma AJikPirZmrpaP59L6Gqhnn 19356:26329）、
> 商品主图区（Figma AJikPirZmrpaP59L6Gqhnn 25708:142881，对应 `packages/blocks/src/product-gallery/`）。
> 封装 antd-mobile `Swiper`。

## 什么时候用

需要横向滑动切换的多图/多卡片场景：首页头图 Banner、商详主图。

## 什么时候不用

- 只有一张图、且不需要任何切换能力 → 直接用 `<img>`，不需要 `Swiper`
- 需要点击放大查看/多图预览 → 用 `ImageViewer`（可以配合 `Swiper` 的 `onIndexChange` 决定 `ImageViewer` 打开时显示第几张）

## Props

| 参数 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `children` | `ReactNode` | 必填 | 每个直接子节点渲染为一张幻灯片（内部用 `React.Children.toArray` 展开），至少 1 个 |
| `aria-label` | `string` | 必填 | 轮播区域（`role="region"`）的无障碍名称 |
| `defaultIndex` | `number` | `0` | 初始索引，不受控 |
| `loop` | `boolean` | `false` | 是否循环 |
| `autoplay` | `boolean` | `false` | 是否自动播放；开启时鼠标悬停/键盘焦点进入会暂停 |
| `autoplayInterval` | `number` | antd-mobile 默认 3000 | 自动播放间隔（毫秒） |
| `onIndexChange` | `(payload: { index }) => void` | — | 索引变化时触发（对象参数，CONVENTIONS.md §1；封装的 antd-mobile Swiper 自身以位置参数回调，本组件在边界转换成对象） |
| `className` | `string` | — | 落在 antd-mobile `.adm-swiper` 根节点（与内置的 `ddmc-swiper` 合并），不是外层 `role="region"` 包装层 |
| `style` | `CSSProperties` | — | 同上落在 `.adm-swiper` 根节点；可用来覆盖 antd-mobile 的 `--height`/`--width`/`--border-radius`/`--track-padding` |

`ref`（`SwiperRef`）：`{ swipeTo(index), swipeNext(), swipePrev() }`，转发自 antd-mobile 自己的 `SwiperRef`，供编程式切换（如测试、或外部按钮控制）。

幻灯片内容自身负责撑起高度（`Swiper` 默认 `--height: auto`，即 antd-mobile 的默认行为）：可以是带
固有宽高的 `<img>`，也可以是显式 `style={{'--height': '...'}}` 时用 `h-full w-full` 撑满的任意内容。

## 决策：指示点样式的证据来源

首页 Banner 与商品主图区**都只有静态单图，没有多图轮播**：

- 首页 Banner 是一张静态图，没有任何切换/指示点。
- 商品主图区只展示第一张图；对应的本仓库楼层
  `product-gallery/rules.md:13` 明确写着"当前只展示 `images[0]`，其余留待后续阶段实现轮播"。

因此没有专属于"图片轮播指示点"的几何/颜色证据。改用唯一真实存在的圆点分页指示器——
关联推荐楼层的翻页点（Figma AJikPirZmrpaP59L6Gqhnn 25708:143259）——作为最接近的同类证据：

- **几何**：直径 6、间距 6、
  全圆角。分别精确匹配既有阶梯 `size.6`/`space.6`，圆角复用
  既有组件值 `radius.full`，均不新注册数值。选中态与未选中态**大小相同**，只有颜色不同——因此
  `swiper.css` 把 `--active-dot-size` 显式设成与 `--dot-size` 相同的变量，不使用 antd-mobile 默认的
  "选中态更宽的胶囊"效果。
- **颜色**：关联推荐的圆点未选中色是 `dark.black20`、选中色是 `dark.black50`，但那是
  圆点叠在**白色卡片**上的场景。本组件的轮播叠在**照片**上（首页头图、商品主图），照搬深色圆点在
  任意照片背景上的对比度不可控。色板对"叠在照片/深色遮罩之上的元素"有一套专用的半透明白色阶梯
  （`light.*`，Figma An7YbG0EWIpL2ha3r1Wd0B 10:30648）——商品主图区锚点胶囊的文字/图标就是用这套
  阶梯里最亮的 `light.white`。指示点颜色改用
  同一套阶梯：选中态取 `light.white`（100% 不透明白，`color.white.1000`），未选中态取 `light.tertiary`
  （35% 透明白，`color.white.1000-a35`）——与该阶梯自身"越往后越弱化"的层级含义一致。这两个值都是
  已经登记好的 primitive token（阶段 2 普查产出），不是新引入的十六进制字面量。

指示点的**位置**（水平轮播默认贴底 6px）保留 antd-mobile 自己的默认值，没有改——两处证据都不含
可比对的指示点位置信息。

## 决策：carousel 语义靠外层包装元素补齐，不是覆盖 antd 内部结构

WAI-ARIA carousel pattern 要求容器 `role="region"` + `aria-roledescription="carousel"` + 无障碍名称，
每张幻灯片 `role="group"` + `aria-roledescription="slide"` + `aria-label`（"第 N 张，共 M 张"）。
antd-mobile 的 `Swiper`/`Swiper.Item` 的 `NativeProps` 类型（`node_modules/antd-mobile/es/utils/
native-props.d.ts`）只有 `className`/`style`/`tabIndex` 加 React 的 `AriaAttributes`（即所有
`aria-*`），**不包含 `role`**——`withNativeProps` 的实现（同目录 `native-props.js`）只按 `data-`/`aria-`
前缀转发属性，`role` 传进去也不会转发到真实 DOM 上。

`aria-roledescription`/`aria-label` 能直接传给 `<AntdSwiper>`（落在 `.adm-swiper` 根节点上），但
`role="region"`/`role="group"` 传不进去。因此本组件在最外层包一个我们自己的 `<div role="region"
aria-roledescription="carousel" aria-label={...}>`，每张幻灯片也在 `<Swiper.Item>` 内部再包一层
`<div role="group" aria-roledescription="slide" aria-label="...">`——两处都是我们自己渲染的元素，
不是查询/篡改 antd 内部结构（不属于总体架构方案 §5.3 的"大面积覆盖内部结构"退出条件，只是常规的
组件组合）。

## 决策：`className`/`style` 落在 `AntdSwiper` 本身，不是外层 `role="region"` 包装层

`Swiper` 对外的 `className`/`style` 曾经先写在最外层的 `role="region"` 包装 `div` 上（想着 CSS 自定义
属性会向下继承，反正 `.adm-swiper` 用得到）。TDD 补一条"幻灯片内容没有固有宽高时也要能撑满 `--height`"
的浏览器测试后发现这样不生效：antd-mobile 的 `swiper.css`（`node_modules/antd-mobile/es/components/
swiper/swiper.css`）在 `.adm-swiper` **自己**这个节点上重新声明了 `--height: auto`/`--width: 100%`/
`--border-radius: 0`/`--track-padding: 0`，和指示点 `.adm-page-indicator` 重新声明 `--dot-color` 等
同一个模式（见 `swiper.css` 顶部注释）——写在祖先节点上的同名自定义属性会被这层重新声明遮蔽。修复：
`className`/`style` 直接传给 `<AntdSwiper>`（`className` 与固定的 `'ddmc-swiper'` 合并），不再挂在
外层包装 `div` 上；外层 `div` 只保留 `role="region"` 等语义属性和悬停/焦点事件。

## 决策：幻灯片包装层显式 `h-full w-full`，不能让百分比高度链路在这里断开

antd-mobile 的 `Swiper` 默认 `--height: auto`（内容撑起高度），由 `.adm-swiper-track`/
`-track-inner`/`-slide`/`-item` 逐层 `height: 100%` 把这个（可能是 auto、也可能是调用方显式设置的）
高度往下传递给 `Swiper.Item` 的子节点。本组件在 `<Swiper.Item>` 内部插入的 `role="group"` 包装层
一旦不显式声明同样的 `h-full w-full`，就会在这条百分比链路中间断开——TDD 写的浏览器测试用一个没有
固有尺寸的纯色 `<div>`（不是 `<img>`）当幻灯片内容、外层显式 `style={{'--height':'200px'}}`，第一版
实现测出来高度是 0：包装层没有百分比高度可继承，子节点的 `h-full` 因此也拿不到可解析的参照对象。
（本组件示例 `swiper.demos.tsx` 用的是自带固有宽高的内嵌 SVG `<img>`，这类内容即使包装层断开百分比
链路也会退回图片自身的固有尺寸渲染正常——测试如果只用示例这种内容会掩盖问题，因此专门补了不依赖固有
尺寸的这一条。）修复后 `role="group"` 包装层带 `className="block h-full w-full"`，任意内容都能正确
撑满 `Swiper`（不论其高度来自 antd 默认的 `auto`+内容尺寸，还是调用方显式覆盖的 `--height`）。

## 决策：自动播放悬停/焦点暂停靠外层状态，不是覆盖 antd 内部逻辑

antd-mobile 的 `Swiper`（`node_modules/antd-mobile/es/components/swiper/swiper.js`）自动播放的
`useEffect` 只在 `dragging` 为真时暂停，没有任何悬停/焦点相关的逻辑。本组件在外层 `role="region"`
容器上加 `onMouseEnter`/`onMouseLeave`/`onFocus`/`onBlur` 四个事件，维护一个本地 `paused` 状态，
实际传给 `<AntdSwiper>` 的 `autoplay` 是 `autoplay && !paused`——悬停或焦点进入轮播区域时把有效
`autoplay` 置为 `false`（antd 自己的 effect 会因为 `autoplay` 依赖变化正确清掉定时器），离开后恢复。
同样是外层组合，不需要碰 antd 内部实现。

## 决策：示例幻灯片用内嵌 SVG data URI，不引入图片资源

`Swiper` 是通用轮播容器，示例不需要真实商品照片；`packages/ui/src` 里没有任何既有的图片素材可以
复用（商品主图区的真实图（radish-main.jpg 等）在 `packages/blocks`，依赖方向不允许 `ui` 反向引用）。
`swiper.demos.tsx` 用一个纯色矩形 + 文字的内嵌 SVG（`data:image/svg+xml`）代替真实照片，颜色取自
色板 primitive 层（`values.color.green['500']` 等），不是写死的十六进制字面量，也不引入任何二进制
资源或外部下载。

## 组件状态：draft

轮播的指示器取值没有直接的设计依据——指示器的颜色与尺寸取自最接近的同类证据（关联推荐的分页点、商品主图区的浅色叠层色阶），属于有理由的推断而不是直接测量（见 task-13b-report.md 第 6 节与 rules.md「决策」）。task-14-rulings.md 裁决 5 明确把这种「视觉仍含未核实推断」的情况留在 draft。交互、键盘与示例覆盖均已满足；变成 stable 需要：在 Figma 首页 Banner / 商详主图的设计上下文里核对指示器的颜色、尺寸、间距（令牌到位后普查，或 Figma 桌面端取设计上下文）。

## 示例

```tsx
import { Swiper } from '@ddmc-ds/ui'

function HomeBanner({ images, onChange }: { images: string[]; onChange?: (i: number) => void }) {
  return (
    <Swiper aria-label="首页头图轮播" onIndexChange={({ index }) => onChange?.(index)}>
      {images.map((src) => (
        <img key={src} src={src} alt="" className="block h-full w-full object-cover" />
      ))}
    </Swiper>
  )
}
```

## 常见误用

- 只有 1 张内容仍手动传 `indicator`/额外包一层分页点：`Swiper` 已经在只有 1 个子节点时自动隐藏指示点
- 依赖 antd-mobile 自己的自动播放做悬停暂停：antd-mobile 本身不提供这项能力，必须通过本组件的
  `autoplay` 才有暂停效果，绕开本组件直接用 `antd-mobile/Swiper` 不会有这个行为

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 点击放大查看/多图预览 | `ImageViewer` |

## 图片拖动交互（2026-11-04）

多张轮播支持鼠标横向拖动和触屏滑动。容器阻止图片原生 dragstart，避免浏览器拖图片的行为抢走轮播手势；不改变幻灯片视觉、指示点或索引回调。单张示例只有一张内容，无可切换项。

## 搜索促销组合（2026-11-20）

slideSize 为每张幻灯片占可视区的百分比，不传仍为 100；showIndicator 默认 true，业务使用自己的页码指示器时可传 false。默认轮播、默认指示点与自动播放行为不变。

SearchPromotionCard 复用 loop=true 实现最后一页继续滑回第一页，不启用自动播放。卡片按 3 件商品成一页，业务自己的底部指示点与实际页数一一对应；列表根据实际容器宽度和已有商品宽度/间距计算 slideSize，保持固定宽商品与下一件露出。

## 连续手势逐页切换（2026-11-23）

stepByGesture 默认为 false，保留既有轮播行为。搜索促销卡启用 true：有效横滑按手势开始时已确认的索引前进或后退一页，原生动画仍由 Swiper 承担；不从尚未结束的弹簧动画位置重新推算页码。窗口级 pointerup/pointercancel 负责手指移出卡片和取消手势的收尾，卸载时清除监听及待执行帧。垂直滑动和点击不翻页。
