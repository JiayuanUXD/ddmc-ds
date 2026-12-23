# 无限滚动（InfiniteScroll）使用规则

> 没有无限滚动的设计稿可比对。文案（"加载中…"/"没有更多了"）是本任务的确定值（task-13-rulings.md
> 13b 裁决 4），不是从设计稿量出来的。封装 antd-mobile `InfiniteScroll`。

## 什么时候用

列表滚动到底部附近时需要自动加载更多数据：商品瀑布流、订单列表等分页列表的"上拉加载更多"。

## 什么时候不用

- 数据一次性全部加载完、不分页 → 不需要

## Props

| 参数 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `hasMore` | `boolean` | 必填 | `true` 时滚动到底部附近会触发 `loadMore`、展示"加载中…"；`false` 时停止触发、展示"没有更多了" |
| `loadMore` | `() => Promise<void>` | 必填 | 滚动到容器底部附近（antd-mobile 默认阈值 250px）时触发；返回的 `Promise` resolve 表示这一批数据加载完成 |

## 用法：放在列表内容末尾，不是包住列表

```tsx
<div className="overflow-y-auto">
  {items.map((item) => <ProductCard key={item.id} {...item} />)}
  <InfiniteScroll hasMore={hasMore} loadMore={loadMore} />
</div>
```

`InfiniteScroll` 是一个"哨兵"元素，放在列表末尾；不是一个包住列表内容的容器组件——与 antd-mobile
自己的用法一致。

## 决策：不需要任何 CSS 覆盖

`InfiniteScrollProps` 的 `NativeProps`（`node_modules/antd-mobile/es/components/infinite-scroll/
infinite-scroll.d.ts`）不带任何自定义 CSS 变量（不像 `Swiper`/`ImageViewer` 那样有
`--height`/`--z-index` 这类需要覆盖的入口）。文案改用自己的 `children` 渲染函数（见下），完全绕开
antd 默认的 `--adm-color-weak`/`--adm-font-size-main`，因此也不需要覆盖这两个变量——这是"先考虑
映射到 antd CSS 变量，再考虑更重的介入"这条覆盖纪律下的结论：本组件不需要走到"映射 CSS 变量"这一
步，直接换掉默认渲染内容就足够，没有 `<kebab>.css` 文件。

## 决策：文案通过自定义 `children` 渲染函数提供，不用 antd 默认的 `InfiniteScrollContent`

antd-mobile 默认的 `children` 渲染（`node_modules/antd-mobile/es/components/infinite-scroll/
infinite-scroll.js` 的 `InfiniteScrollContent`）用 `locale.common.loading`（"加载中"，无省略号）+
一个 `DotLoading` 动画组件表示加载中，`locale.InfiniteScroll.noMore`（"没有更多了"，与本任务要求
的文案精确一致）表示没有更多。本任务要求的加载中文案"加载中…"带一个真实的省略号字符，与 antd 默认
的"加载中"（无省略号，靠动画点代替）不同，因此不能直接用默认渲染，改成自己的 `children` 渲染函数：

```tsx
{(hasMore, failed, retry) => <StatusText hasMore={hasMore} failed={failed} retry={retry} />}
```

`StatusText` 只在 `hasMore` 为 `true`/`false` 两种情况分别显示"加载中…"/"没有更多了"（纯文字，没有
`DotLoading` 动画）——纯文字而不是带动画的原因还有一个：demo 截图要求"渲染出 settled 状态"，一个
逐帧变化的加载动画不会有稳定的截图。

## 决策：加载失败复用 antd-mobile 自己的官方翻译，不是本组件编的文案

本任务的裁决只要求"加载中…"/"没有更多了"两句文案，没有要求处理加载失败。但 `loadMore` 抛错时
antd-mobile 内部确实会把 `failed`/`retry` 传给 `children` 渲染函数，不处理的话会一直卡在"加载中…"、
且没有重试入口——因此仍然处理了这个分支，但没有自己编"加载失败"/"重试"这两个词，而是通过
`useConfig()` 读 antd-mobile 自己的 `locale.InfiniteScroll.failedToLoad`/`retry`
（antd-mobile 5.43.0 未挂 `ConfigProvider` 时的全局默认值就是 `zh-CN`，见
`node_modules/antd-mobile/es/components/config-provider/config-provider.js` 的
`defaultConfigRef`，不需要包一层 `DeviceProvider`/`ConfigProvider` 才能拿到中文）——复用 antd 自己
已经内置的官方翻译，不是新写的文案，也不需要单独引用/核实来源。重试按钮用 `Pressable`（项目里
可交互元素的统一约定），不是 antd 默认渲染里那个裸的 `<a onClick>`。

## 决策：观测标记直接落在真实 DOM 上，不需要占位元素

antd-mobile 的 `InfiniteScroll`（`infinite-scroll.js`）用 `withNativeProps(props, ...)` 包装自己的
根节点，`data-*` 会正确转发——与 `Sheet` 同类（`Toast`/`ImageViewer` 那种因为上层组件手工列属性表、
没有透传入口才需要占位 `<span>` 技术的情况，这里不存在）。

## 决策：滚动容器的识别完全依赖 antd-mobile 自己的 `getScrollParent`，没有额外接线

antd-mobile 的 `InfiniteScroll`（`infinite-scroll.js`）内部用 `getScrollParent`
（`node_modules/antd-mobile/es/utils/get-scroll-parent.js`）从自己的 DOM 节点向上找最近一个
`overflow-y: auto/scroll/overlay` 且 `scrollHeight > clientHeight` 的祖先，找不到才退回 `window`。
这天然支持"设备容器内部自己的滚动区域"（如 `packages/blocks/src/templates/secondary/index.tsx` 的
`overflow-x-hidden overflow-y-auto` 内容区）——`InfiniteScroll` 不需要知道自己被放进了什么容器，
不需要任何 `getContainer`/`useDeviceContainer` 之类的接线（这一点与 `Sheet`/`Toast`/`ImageViewer`
这些需要挂载到设备容器的浮层组件不同：`InfiniteScroll` 不是浮层，是普通的内联内容，跟着它所在的
滚动容器走就是正确行为）。

## 组件状态：draft

无限滚动没有可比对的设计证据（task-13b-report.md 明确记录），加载中/没有更多了/加载失败的文案与样式沿用 antd-mobile 并映射设计变量。按 task-14-rulings.md 裁决 5「没有证据即 draft」保持 draft。交互与示例覆盖已满足；变成 stable 需要：在 Figma 列表页的设计上下文里核对底部加载状态的文案与样式。

## 示例

```tsx
import { useState } from 'react'
import { InfiniteScroll } from '@ddmc-ds/ui'

function ProductList() {
  const [items, setItems] = useState<Product[]>([])
  const [hasMore, setHasMore] = useState(true)

  async function loadMore() {
    const next = await fetchNextPage()
    setItems((prev) => [...prev, ...next.items])
    setHasMore(next.hasMore)
  }

  return (
    <div className="overflow-y-auto">
      {items.map((item) => <ProductCard key={item.id} {...item} />)}
      <InfiniteScroll hasMore={hasMore} loadMore={loadMore} />
    </div>
  )
}
```

## 常见误用

- 把 `InfiniteScroll` 当容器包住列表内容：它是放在列表末尾的哨兵元素，不是容器
- 放进一个没有 `overflow-y: auto/scroll` 的祖先容器里、又期待它监听某个特定的内部滚动区域：找不到
  可滚动祖先时会退回监听 `window`

## 使用现状：预留（设计负责人 2026-12-06 定）

截至 2026-12-06，没有任何楼层、业务组件或页面配置使用无限滚动（InfiniteScroll）。设计负责人决定先保留并标注为「预留」，不删除：它是为以后的页面准备的，等有楼层真正用到时再按实际需求补齐示例和设计对照。

- 状态不变（该组件的「组件状态」一节照旧），「预留」只说明目前没有使用方，不代表已废弃。
- 要退场，必须走「先找替代变量/组件、改完所有引用再删」的流程，并由设计负责人决定。
