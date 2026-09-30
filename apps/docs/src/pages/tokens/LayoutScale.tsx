// 版式：`layout.*`（安全区 safe-area.top/bottom、屏幅 screen.width/height）。屏幅是 390×844（layout.screen，D-7）这种
// 远超一行能放下的尺寸，安全区（34px/44px）量级又和屏幅差太远，两者不适合画在同一个比例尺里——
// 这里不强行画比例图，只用一个通用图标做视觉标记，值本身（准确的像素数）已经在取值文字里。
import { Icon } from '@ddmc-ds/ui'
import { layoutTokens } from '../../data/tokens.js'
import { TokenRow } from './TokenRow.js'

export function LayoutScale() {
  return (
    <div className="flex flex-col">
      {layoutTokens.map((t) => (
        <TokenRow key={t.path} token={t} preview={<Icon name="iPhone" size={24} className="docs-fg-muted" />} />
      ))}
    </div>
  )
}
