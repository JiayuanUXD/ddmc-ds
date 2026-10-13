// pnpm docs:thumbnails 的取景页（index.html）：按查询参数 name、demo 渲染一个契约的一个示例，生成脚本对 #root 截透明背景的图。
// 渲染方式与各包的截图基准图一致（packages/*/test/browser 的截图循环）：示例外面包一层 line-height: 0 的 div（原因见 packages/ui/test/browser/components.test.tsx
// 「组件示例截图基准」的注释），样式只有组件自己的 @ddmc-ds/ui/styles.css（各包浏览器测试的 setupFiles 同一份），页面不设底色——截图用 omitBackground
// 去掉浏览器默认的白底，组件以外就是透明的。
// 价格字体（DdmcSans）主动加载、页面上的图片都加载完（与各包截图测试的 ensurePriceFontLoaded、ensureImagesLoaded 同样的做法），再给 <html> 打上
// data-thumbnail-ready，生成脚本等它出现才截图；找不到示例时打上 data-thumbnail-error，生成脚本报错退出。
//
// 查询参数 theme=dark（组件暗黑模式 D5，暗色缩略图）：示例外面那层 div 写 data-theme="dark"，与各包暗色截图基准图的渲染方式一致（D4），
// 只是不铺页面底——缩略图要透明背景，组件以外仍是透明的。
//
// 先等一次鼠标按下再渲染（页面打上 data-thumbnail-waiting，生成脚本在空白处点一下）：浮层（Menu、Dialog、Sheet）打开时用程序把焦点移进去，
// 一个从没有过鼠标操作的新页面里，Chromium 会给这种程序设置的焦点画焦点环（:focus-visible），Menu 第一项外面多一圈蓝框。截图基准图里没有：
// 各包的截图测试跑在 Vitest 的测试页里，之前已经有过鼠标点击。先点一下，让焦点来自鼠标操作之后，焦点环就不画了，与截图基准一致。
import '@ddmc-ds/ui/styles.css'
import { createRoot } from 'react-dom/client'
import { allDemos } from '../../src/data/demos.js'

const params = new URLSearchParams(window.location.search)
const name = params.get('name') ?? ''
const demoName = params.get('demo')
const dark = params.get('theme') === 'dark'
// 只认示例表自己的键（Object.hasOwn），与 src/preview/PreviewComponent.tsx 同一写法
const demo = Object.hasOwn(allDemos, name) ? allDemos[name]!.find((d) => d.name === demoName) : undefined

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))

async function whenSettled(): Promise<void> {
  await nextFrame()
  await Promise.all([...document.fonts].filter((f) => f.family.replace(/^['"]|['"]$/g, '') === 'DdmcSans').map((f) => f.load()))
  await document.fonts.ready
  await Promise.all(
    [...document.images].map((img) =>
      img.complete
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
            img.addEventListener('load', () => resolve(), { once: true })
            img.addEventListener('error', () => resolve(), { once: true })
          }),
    ),
  )
  await nextFrame()
}

if (!demo) {
  document.documentElement.dataset.thumbnailError = `找不到示例：${name} / ${demoName ?? ''}`
} else {
  window.addEventListener(
    'pointerdown',
    () => {
      delete document.documentElement.dataset.thumbnailWaiting
      createRoot(document.getElementById('root')!).render(
        <div data-theme={dark ? 'dark' : undefined} style={{ lineHeight: 0 }}>
          {demo.render()}
        </div>,
      )
      void whenSettled().then(() => {
        document.documentElement.dataset.thumbnailReady = ''
      })
    },
    { once: true },
  )
  document.documentElement.dataset.thumbnailWaiting = ''
}
