// 圆角与阴影阶梯：`radius.*`/`shadow.*`，一个组件覆盖两个类别（按 category 切换），因为两者都是
// 「小样本、直接画出示例形状」的同一种展示方式。
//
// 原始值（阶段 2 任务 7 修复轮 1，重要项 1）：圆角阶梯的数字档位也是 `dimension.*` 的别名，但原始值
// 不单独展示；页面使用对应的语义阶梯。
import { pxValue, radiusTokens, shadowTokens } from '../../data/tokens.js'
import { ShadowSwatch } from './ShadowSwatch.js'
import { TokenRow } from './TokenRow.js'

// fix round 1 item 4：`radius.smoothing` 是超椭圆平滑度系数（type: number，值 0.6，没有单位），
// 不是边框圆角像素值——塞进 borderRadius 会被浏览器当无效值直接忽略（渲染成直角方块，看不出任何
// 意义）。圆角阶梯只把 `type === 'dimension'` 的条目画成形状，其余非尺寸值单独列成数值行，附一句
// 说明防止被误当成像素值使用。
const SMOOTHING_NOTE = '数值型，超椭圆平滑度系数，不是边框圆角像素值'

export interface RadiusShadowProps {
  category: 'radius' | 'shadow'
}

export function RadiusShadow({ category }: RadiusShadowProps) {
  if (category === 'shadow') {
    return (
      <div className="flex flex-col">
        {shadowTokens.map((t) => (
          <TokenRow key={t.path} token={t} preview={<ShadowSwatch cssVar={t.cssVar} />} />
        ))}
      </div>
    )
  }

  const shapeTokens = radiusTokens
    .filter((t) => t.type === 'dimension' && !['radius.0', 'radius.1', 'radius.1-5', 'radius.5', 'radius.8', 'radius.10', 'radius.14', 'radius.16', 'radius.44', 'radius.card'].includes(t.path))
    .sort((a, b) => pxValue(a.value) - pxValue(b.value))
  const valueTokens = radiusTokens.filter((t) => t.type !== 'dimension')

  return (
    <div className="flex flex-col gap-16">
      <p className="type-standard-12 docs-fg-subtle">新组件优先使用小圆角 3px、中圆角 6px、卡片圆角 12px；胶囊和圆形使用全圆角。其他保留档位按实际设计使用。</p>
      <div className="flex flex-col">
        {shapeTokens.map((t) => (
          <TokenRow
            key={t.path}
            token={t}
            preview={<div className="h-44 w-44 border docs-border docs-bg-stage" style={{ borderRadius: `var(${t.cssVar})` }} />}
            note={t.path === 'radius.12'
              ? '卡片圆角 radius.card 当前引用此档位（12px）。'
              : ['radius.30', 'radius.32'].includes(t.path)
                ? '历史兼容档位：用于保持已有普查覆盖，不作为新组件默认选项。'
              : t.path === 'radius.full'
                ? '用于胶囊、圆形及固定尺寸的全圆角控件，包括价格标签、搜索框、优惠券按钮、会员操作按钮与指示条。非对称圆角及普通圆角矩形保留各自档位。'
                : undefined}
          />
        ))}
        {valueTokens.map((t) => (
          <TokenRow key={t.path} token={t} preview={<div className="h-44 w-44" />} note={SMOOTHING_NOTE} />
        ))}
      </div>
    </div>
  )
}
