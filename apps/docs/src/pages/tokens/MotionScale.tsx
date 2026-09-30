// 动效（演示）：`motion.*`（时长 duration.fast/normal/slow、缓动 easing.accelerate/decelerate/
// standard）。时长与缓动是两组独立的变量，不是"一档时长搭一档缓动"的组合值，所以演示做成可以
// 分别选时长、选缓动，再点播放触发一次真实的 CSS transition——比起给每个变量单独画一行静态色块，
// 这样才能让人感受到"选了不同的时长/缓动，动画看起来有什么不同"。
import { Pressable } from '@ddmc-ds/ui'
import { useState } from 'react'
import { formatTokenValue, motionTokens, sizeTokens } from '../../data/tokens.js'
import { TokenRow } from './TokenRow.js'

const durationTokens = motionTokens.filter((t) => t.path.startsWith('motion.duration.'))
const easingTokens = motionTokens.filter((t) => t.path.startsWith('motion.easing.'))
const smallSize = sizeTokens.find((t) => t.path === 'size.16')
const largeSize = sizeTokens.find((t) => t.path === 'size.36')

function MotionDemo() {
  const [durationPath, setDurationPath] = useState(durationTokens[0]?.path ?? '')
  const [easingPath, setEasingPath] = useState(easingTokens[0]?.path ?? '')
  const [active, setActive] = useState(false)

  const duration = durationTokens.find((t) => t.path === durationPath)
  const easing = easingTokens.find((t) => t.path === easingPath)
  const boxSize = active ? largeSize : smallSize

  return (
    <div className="flex flex-col gap-16 rounded-8 docs-bg-muted p-16">
      <div className="flex flex-wrap items-center gap-16">
        <label className="flex items-center gap-8">
          <span className="type-standard-12 docs-fg-muted">时长</span>
          <select
            className="rounded-8 border docs-border docs-bg-surface px-9 py-4 type-standard-12 docs-fg"
            value={durationPath}
            onChange={(e) => setDurationPath(e.target.value)}
          >
            {durationTokens.map((t) => (
              <option key={t.path} value={t.path}>
                {/* fix round 1（P3-R11）：t.value 现在已经是带单位的字符串（如 "200ms"），
                    不能再手动拼 "ms" 后缀，否则会显示成 "200msms"——formatTokenValue 是
                    唯一的格式化入口，这里复用它而不是自己再写一遍 String(t.value) */}
                {t.label}（{formatTokenValue(t)}）
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-8">
          <span className="type-standard-12 docs-fg-muted">缓动</span>
          <select
            className="rounded-8 border docs-border docs-bg-surface px-9 py-4 type-standard-12 docs-fg"
            value={easingPath}
            onChange={(e) => setEasingPath(e.target.value)}
          >
            {easingTokens.map((t) => (
              <option key={t.path} value={t.path}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <Pressable onPress={() => setActive((v) => !v)} className="docs-pressable w-fit rounded-4 docs-bg-accent px-9 py-4 type-standard-12 docs-fg-on-accent">
          播放
        </Pressable>
      </div>
      <div className="flex h-44 w-72 items-center justify-center rounded-12 border docs-border docs-bg-surface">
        <div
          className="rounded-8 docs-bg-accent"
          style={{
            width: boxSize ? `var(${boxSize.cssVar})` : undefined,
            height: boxSize ? `var(${boxSize.cssVar})` : undefined,
            transitionProperty: 'width, height',
            // fix round 1（P3-R11）：以前 --motion-duration-* 是不带单位的裸数字，这里用
            // calc(var(...) * 1ms) 把它换算成合法的 <time>；现在 CSS 变量本身就带 ms 单位
            // （duration 类型），直接引用即可，calc 换算已经不需要、也会算出双重单位的非法值。
            transitionDuration: duration ? `var(${duration.cssVar})` : undefined,
            transitionTimingFunction: easing ? `var(${easing.cssVar})` : undefined,
          }}
        />
      </div>
    </div>
  )
}

export function MotionScale() {
  return (
    <div className="flex flex-col gap-24">
      <MotionDemo />
      <div className="flex flex-col">
        {motionTokens.map((t) => (
          <TokenRow
            key={t.path}
            token={t}
            preview={<span className="type-standard-11 docs-fg-subtle">{t.path.startsWith('motion.duration.') ? '时长' : '缓动'}</span>}
          />
        ))}
      </div>
    </div>
  )
}
