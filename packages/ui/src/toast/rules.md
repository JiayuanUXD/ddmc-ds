# Toast（轻提示）使用规则

封装 antd-mobile `Toast`。参考：Figma An7YbG0EWIpL2ha3r1Wd0B 8783:9938。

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

## 视觉：气泡样式映射到设计变量

`Toast` 有专门的 `toast.css`（`.ddmc-toast` 类名作用域，与 `sheet.css` 的写法一致）：`showToast`/
`<Toast>` 都给 antd-mobile `Toast.show` 传了 `maskClassName: 'ddmc-toast'`，把气泡（`.adm-toast-main`/
`.adm-toast-main-text`，antd-mobile 没有为它单独暴露 className 入口）的背景色、圆角、内边距、
最小/最大宽度、背景模糊、文字样式全部从 antd-mobile 默认值改成设计稿的取值（深色圆角气泡 +
`backdrop-filter: blur(2px)` + 白色文字），对应的设计变量登记在
`packages/tokens/src/component/toast.json`（`toast.bg`/`.radius`/`.padding`/`.min-width`/
`.max-width`/`.blur`/`.text`；文字颜色复用现有语义值 `color.text.inverse`，没有重复登记）。
遮罩本身（`.adm-toast-mask`）保持 antd-mobile 默认的透明、不拦截点击（`opacity: 0`），不打断
当前操作，只在 `z-index` 上做了映射（见下）。

设计稿里的「成功/错误/警告/加载」四种图标类型本阶段未迁移——antd-mobile
自带的 `icon: 'success' | 'fail' | 'loading'` 用的是 `antd-mobile-icons`，不是本设计系统的
`<Icon>`，暴露这个参数需要先解决"允许一个例外用第三方图标"还是"自己接管图标渲染"的问题；共享接口里
`showToast` 的签名也只有 `text`/`duration`，不含图标类型，本任务不展开，需要时再评估。`toast.css`
里因此也只覆盖了「基础」纯文字变体对应的 `.adm-toast-main-text` 组合类，没有处理图标变体的
`.adm-toast-main-icon`。

## 层级

`--z-index` 显式设为 `var(--z-toast)`（组件值 `z.toast`，300），高于 `Sheet` 的 `var(--z-sheet)`
（200）——半屏面板打开时弹出的轻提示（比如"已加入购物车"）会显示在面板之上，不会被盖住。

## 组件文档里的示例

组件文档的示例与「全部组件」的缩略图里只画提示气泡本身，一直显示、不自动消失；在页面里用的时候照旧居中弹出、到时自动消失。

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

## 组件状态：draft

视觉尚未与设计稿逐项核对：本组件源自阶段 1，阶段 1 没有产出属性级对照表（见
`docs/superpowers/reports/2026-09-25-phase1-acceptance.md`），按 task-14-rulings.md 裁决 5
「absence of evidence means draft」保持 draft。`onClose` 回调在自动消失后触发，不是用户按压触发的可交互控件，因此「交互与键盘测试」不适用于
点击/键盘维度；`test/browser/overlays.test.tsx`
的「Toast」相关 describe 块已经覆盖了展示/自动关闭时长/声明式用法这些真正需要验证的行为。
**升级为 stable 需要**：补一份 `Toast` vs 设计稿「Toast」（Figma An7YbG0EWIpL2ha3r1Wd0B 8783:9938）的
属性级对照表；若设计稿没有直接对应的轻提示组件，需要设计负责人确认对照依据。
