# Toast（轻提示）使用规则

封装 antd-mobile `Toast`。参考：ddds `src/components/Toast/`。

## 用这个组件的条件

轻量非打断的操作反馈，居中浮于设备容器，自动消失（如"已加入购物车""已收藏"）。

## 不用这个组件的条件

- 需要用户确认/操作 → 用 `弹窗`（尚未迁移）
- 底部滑出的半屏操作面板 → 用 `Sheet`
- 页面级错误状态展示 → 用专属错误页，不用 Toast

## 生产代码用 `showToast`，不要用 `<Toast>` 组件

```ts
import { showToast } from '@ddmc-ds/ui'

showToast('已加入购物车')
showToast('提交中，请稍候', { duration: 0 }) // 永不自动关闭，需要业务自己调用 clearToast() 关闭
```

`showToast(text, options?)` 是一个普通函数，不需要在组件树里维护 `visible` 状态；页面配置里的
`{ action: 'toast', text }` 动作（共享接口 D）直接对应这个函数。`<Toast>` 声明式组件只用于示例/文档，
内部转发到同一套 `Toast.show`/`close` API。

## 挂载容器

`showToast` 挂载到 `DeviceProvider` 记录的「当前设备容器」，不是 antd-mobile 默认的 `document.body`
——预览、导出裁切时表现正确。没有挂载中的 `DeviceProvider` 时退回 `document.body`（不报错）。

**已知限制**：这个「当前容器」是模块级单例（最近一个挂载中的 `DeviceProvider`），不是按组件树位置
精确解析——同一时间只有一个「手机框」在场时（阶段 1 的预览/导出/测试都是如此）没有问题；如果将来
需要同时预览多个独立设备框，这里需要重新设计（比如通过某种「当前活跃设备」上下文显式指定）。

## 关键参数

- `duration`：默认 2000ms 自动消失（antd-mobile 自带默认值）；传 `0` 永不自动关闭，需要业务代码在
  合适的时机调用 `clearToast()` 主动关闭（比如异步操作完成后）
- 文案单行展示，超长由 antd-mobile 自动截断/换行处理，不做特殊改造

## 决策：不追加自定义遮罩/图标样式

不同于 `Sheet`，`Toast` 没有专门的 `toast.css`：antd-mobile `Toast.show` 的遮罩默认透明且不拦截点击
（`opacity: 0`，与 ddds 参考实现「不打断当前操作」的视觉一致），气泡本身的默认样式（深色圆角气泡、
白色文字）已经接近 ddds 的视觉意图，直接使用 antd-mobile 默认样式，只在 `z-index` 上做了映射
（见下）。ddds 参考实现里的「成功/错误/警告/加载」四种图标类型（`assets/icon-*.svg`）本阶段未迁移
——antd-mobile 自带的 `icon: 'success' | 'fail' | 'loading'` 用的是 `antd-mobile-icons`，不是本设计
系统的 `<Icon>`，暴露这个参数需要先解决"允许一个例外用第三方图标"还是"自己接管图标渲染"的问题；
共享接口里 `showToast` 的签名也只有 `text`/`duration`，不含图标类型，本任务不展开，需要时再评估。

## 层级

`--z-index` 显式设为 `var(--z-toast)`（组件值 `z.toast`，300），高于 `Sheet` 的 `var(--z-sheet)`
（200）——半屏面板打开时弹出的轻提示（比如"已加入购物车"）会显示在面板之上，不会被盖住。

## 常见误用

- 用 Toast 替代弹窗做删除确认（Toast 不等用户确认就消失，破坏性操作必须用 `弹窗`）
- 连续多次调用 `showToast`：antd-mobile 内部是单例，新的会替换正在显示的那条，不会叠加

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 需要用户确认 | `弹窗`（尚未迁移） |
| 底部滑出的半屏操作面板 | `Sheet` |
| 页面内持久提示条 | `Notification`（尚未迁移） |
| 页面顶部系统通知 | `NoticeBar`（尚未迁移） |
