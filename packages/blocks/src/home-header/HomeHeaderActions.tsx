import { vars } from '@ddmc-ds/tokens'
import { Icon, LayeredImage, OptionalPressable } from '@ddmc-ds/ui'
import { WELFARE_LAYERS, WELFARE_STAMP_TOP_PERCENT } from './assets/layers.js'

export function HomeHeaderActions({ tone = 'inverse', onMessagePress }: { tone?: 'inverse' | 'dark'; onMessagePress?: () => void }) {
  return (
      <div className="flex shrink-0 items-center gap-12">
        {/* fix round 1（P3-R19）：福利中心图形改为原始三层资产（outer1 渐变底 → outer2 白色
            遮罩 → inner 蔬果插画），不再是"渐变圆 + Icon(Gift)"的简化占位——见 rules.md「决策：
            福利中心图形」。 */}
        <div aria-hidden className="relative shrink-0" style={{ width: vars.size['24'], height: vars.size['24'] }}>
          <LayeredImage layers={WELFARE_LAYERS} />
          <span
            className="absolute whitespace-nowrap"
            style={{
              left: '50%',
              transform: 'translateX(-50%)',
              top: WELFARE_STAMP_TOP_PERCENT,
              font: vars.locationBar.welfareStampText,
              letterSpacing: vars.locationBar.welfareStampTextLetterSpacing,
              color: vars.locationBar.badgeText,
            }}
          >
            免费菜
          </span>
        </div>
        <OptionalPressable aria-label="消息" onPress={onMessagePress} className="hit-area-min relative flex shrink-0 items-center justify-center text-center">
          <Icon name="Bell" size={24} className={tone === 'dark' ? 'icon-primary' : 'icon-inverse'} />
        </OptionalPressable>
      </div>
  )
}
