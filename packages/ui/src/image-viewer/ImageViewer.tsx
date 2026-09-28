// ddds 没有全屏看图组件可比对（首页 Banner、商品主图区都只是静态单图，见 swiper/rules.md「决策：
// 指示点样式的证据来源」），因此本组件没有 ddds 视觉证据表——关闭按钮、遮罩不透明度等取值全部来自
// antd-mobile 自己的默认行为或本组件新写的最小可用样式，详见 rules.md。
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import { ImageViewer as AntdImageViewer } from 'antd-mobile'
import type { MultiImageViewerRef as AntdMultiImageViewerRef } from 'antd-mobile'
import { componentMarkers } from '../contract/index.js'
import { useDeviceContainer } from '../device/index.js'
import { Icon } from '../icon/Icon.js'
import { Pressable } from '../pressable/Pressable.js'
import { imageViewerContract } from './image-viewer.contract.js'
import './image-viewer.css'

export interface ImageViewerProps {
  /** 是否显示 */
  visible: boolean
  /** 图片地址列表，至少 1 张；单图场景传长度为 1 的数组 */
  images: string[]
  /** 初始索引；每次打开（visible 由 false 变 true）都会跳转到这个索引，默认 0 */
  defaultIndex?: number
  /** 索引变化时触发（拖动切换，或调用 ref 的 swipeTo），以 onIndexChange({ index }) 的形式调用
   * （对象参数，CONVENTIONS.md §1） */
  onIndexChange?: (payload: { index: number }) => void
  /** 点击关闭按钮、点击遮罩、点击图片本体或按 Escape 时触发；由调用方负责把 visible 置为 false */
  onClose: () => void
  /** 关闭按钮的文案（同时驱动可见文字与无障碍名称，两者保持一致）；默认"关闭"，可覆盖
   * （CONVENTIONS.md §5：Track B 收口） */
  closeLabel?: string
}

const DEFAULT_CLOSE_LABEL = '关闭'

export interface ImageViewerRef {
  /** 跳转到指定索引 */
  swipeTo: (index: number) => void
}

const markers = componentMarkers(imageViewerContract)

/** 容器内第一个可聚焦元素（本组件的关闭按钮就是容器内唯一一个，不需要 Dialog 那种通用的
 * 多元素扫描/焦点陷阱——ImageViewer 打开时只有关闭按钮这一个可交互控件） */
function firstFocusable(container: HTMLElement | null): HTMLElement | null {
  return container?.querySelector<HTMLElement>('button') ?? null
}

/**
 * 全屏图片查看器：封装 antd-mobile `ImageViewer.Multi`（单图场景传长度为 1 的 `images` 数组，
 * 统一走多图组件，见 rules.md「决策：统一走 Multi，不区分单图/多图两个 antd 组件」）。缩放/拖动/
 * 左右切换手势由 antd-mobile 内部的 `Slide`/`Slides`（`@use-gesture` 实现）提供——这是封装 antd
 * 而不是自研的主要理由，见 rules.md「决策：封装而不是自研」。
 *
 * antd-mobile 的 `ImageViewer`/`MultiImageViewer`（image-viewer.js）手工列出了传给内部 `Mask` 的
 * 固定属性表、没有 `...props` 展开，因此我们没有入口把 `data-ddmc-component` 等观测标记挂到真实
 * 弹出的 DOM 上——与 Toast 的处境相同，改用同样的占位 `<span>` 技术（见 `Toast.tsx`）。
 *
 * 焦点管理（打开时移入关闭按钮、关闭后归还）与 Escape 关闭，antd-mobile 完全没有提供（`Mask`/
 * `Slide`/`Slides` 全文没有任何 `keydown` 监听、没有任何 `focus()` 调用——同 Dialog 自研决策的证据
 * 同一个模式），因此在本组件里自己实现，做法与 `Dialog` 一致（原生 DOM API，不依赖第三方库）。
 */
export const ImageViewer = forwardRef<ImageViewerRef, ImageViewerProps>(function ImageViewer(
  { visible, images, defaultIndex = 0, onIndexChange, onClose, closeLabel = DEFAULT_CLOSE_LABEL },
  ref,
) {
  const container = useDeviceContainer()
  const antdRef = useRef<AntdMultiImageViewerRef>(null)
  const footerRef = useRef<HTMLDivElement>(null)
  const previouslyFocusedRef = useRef<HTMLElement | null>(null)

  useImperativeHandle(ref, () => ({
    swipeTo: (index) => {
      antdRef.current?.swipeTo(index)
      onIndexChange?.({ index })
    },
  }))

  // 每次打开都跳到 defaultIndex：antd-mobile 的 MultiImageViewer 内部索引只在挂载时读取一次
  // props.defaultIndex（`useState(props.defaultIndex)`），组件本身在 visible=false 期间不会卸载
  // （与 Sheet/Popup 同样的常驻挂载模式），第二次打开如果 defaultIndex 变了、或者上一次关闭前手动
  // 滑动过，不会自动回到调用方这次指定的索引——因此在 visible 变为 true 时用 ref 显式（无动画）跳转
  // 一次，确保"打开"这个动作总是从 defaultIndex 开始，语义上与「刚挂载时的默认值」等价。
  useEffect(() => {
    if (!visible) return
    antdRef.current?.swipeTo(defaultIndex, true)
  }, [visible, defaultIndex])

  // 打开时：记录当前聚焦元素，聚焦关闭按钮（容器内唯一的可交互控件）；同时纠正 antd-mobile 的
  // Mask 组件硬编码在自己根节点上的 aria-hidden="true"（node_modules/antd-mobile/es/components/
  // mask/mask.js，MaskProps 没有任何 prop 能关掉它）——这个 aria-hidden 会让整个弹层子树（包括
  // renderFooter 渲染的关闭按钮、甚至 antd 自己那个"背景蒙层"可点击区域）对无障碍树不可见，是
  // "aria-hidden 元素不能是可聚焦元素、也不能包含可聚焦元素"这条 WAI-ARIA 规则的真实违反（真机测试
  // 会表现为屏幕阅读器用户能用 Tab 键聚焦到一个对讲屏幕不可见的按钮）；不摘掉这个可聚焦控件的
  // aria-hidden 祖先，前面做的焦点移入/归还也没有意义——聚焦到的元素对辅助技术形同不存在。
  // 通过 footerRef 用 .closest('.adm-mask') 精确定位到这一个节点（不是查询/依赖更深的未公开内部
  // 结构），只移除这一个被错误设置的属性，不改动其它任何 DOM。
  //
  // 用 requestAnimationFrame 重试而不是只在 effect 里读一次 footerRef.current：antd-mobile 的
  // Mask（node_modules/antd-mobile/es/utils/should-render.js）只在内部 `active` 状态为真时才渲染
  // children（`ImageViewer.js` 传了 `destroyOnClose: true`），而 `active` 由 Mask 自己的淡入
  // spring 的 `onStart` 回调异步置真（`mask.js`）——`visible` 从 false 变 true 这一次 React
  // 提交时，Mask 内部的 `active` 还没跟上（要等 spring 真正开始动画的那一帧），`footerRef.current`
  // 这时候还是 null（footer 还没渲染出来）。直接从 visible=true 挂载（本组件大多数示例/测试的场景）
  // 不受影响——这种情况下 `active` 初始值就是 `useState(props.visible)`，与 `visible` 同步，
  // 没有这一拍异步延迟；只有"从 false 切到 true"的重新打开场景会踩到，用几帧内重试来覆盖两种情况，
  // 不依赖具体是哪一种。
  useEffect(() => {
    if (!visible) return
    previouslyFocusedRef.current = document.activeElement as HTMLElement | null

    let cancelled = false
    function tryFocus(attemptsLeft: number): void {
      if (cancelled) return
      const closeButton = firstFocusable(footerRef.current)
      if (closeButton) {
        footerRef.current?.closest('.adm-mask')?.removeAttribute('aria-hidden')
        closeButton.focus()
        return
      }
      if (attemptsLeft <= 0) return
      requestAnimationFrame(() => tryFocus(attemptsLeft - 1))
    }
    tryFocus(30)

    return () => {
      cancelled = true
      const previous = previouslyFocusedRef.current
      if (!previous) return
      window.setTimeout(() => previous.focus(), 0)
    }
  }, [visible, container])

  // Escape 关闭：antd-mobile 完全没有提供，原生 keydown 监听补齐。
  useEffect(() => {
    if (!visible) return
    function handleKeyDown(e: KeyboardEvent): void {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [visible, onClose])

  return (
    <>
      <span {...markers} style={{ display: 'none' }} />
      <AntdImageViewer.Multi
        ref={antdRef}
        visible={visible}
        images={images}
        defaultIndex={defaultIndex}
        onIndexChange={(index) => onIndexChange?.({ index })}
        onClose={onClose}
        getContainer={() => container}
        mask={{ onClick: onClose }}
        classNames={{
          mask: 'ddmc-image-viewer',
          body: ['ddmc-image-viewer-body', images.length <= 1 ? 'ddmc-image-viewer-body-single' : undefined].filter(Boolean).join(' '),
        }}
        // antd 默认的 Slide 渲染 `<img alt={image}>`，alt 就是 URL（读屏会念出一长串地址）。imageRender
        // 替换成等价的 <img>：原样转发 ref（antd 用它算缩放边界，双指缩放/拖动绑定在外层控制元素上，
        // 不受影响，见 slide.js），保留 draggable={false}，只把 alt 换成中文序号。
        imageRender={(image, { ref, index }) => (
          <img ref={ref} src={image} draggable={false} alt={`图片 ${index + 1}/${images.length}`} />
        )}
        renderFooter={() => (
          <div ref={footerRef} className="flex justify-center pb-12">
            <Pressable aria-label={closeLabel} onPress={onClose} className="min-h-touch-min flex items-center gap-4 px-16 text-inverse">
              <Icon name="Close" size={16} className="icon-inverse" />
              <span className="type-standard-14">{closeLabel}</span>
            </Pressable>
          </div>
        )}
      />
    </>
  )
})
