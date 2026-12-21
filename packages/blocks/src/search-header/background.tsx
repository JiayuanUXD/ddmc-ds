import { vars } from '@ddmc-ds/tokens'
import type { SearchAppearance } from '../search-appearance.js'
import { domeImageStyle, fireworkLayer, fireworkImage } from './layers.js'
import dome from './assets/dome.jpg'
import campaign from './assets/campaign-red.jpg'
import fireworks from './assets/fireworks.webp'

/** 只渲染原稿背景素材，不包含搜索框、状态栏、排序或快筛。 */
export function SearchHeaderArtwork({
  appearance,
  imageSrc,
  statusBarOnly = false,
  offset = 0,
  maskProgress = 0,
}: {
  appearance: SearchAppearance
  imageSrc?: string
  statusBarOnly?: boolean
  offset?: number
  maskProgress?: number
}) {
  if (appearance === 'plain') return null
  const height = appearance === 'dome' ? vars.searchHeader.domeHeight : vars.searchHeader.campaignHeight
  return (
    <div
      aria-hidden
      data-part="search-header-artwork"
      className="pointer-events-none absolute inset-x-0 top-0 overflow-hidden"
      style={{ height: statusBarOnly ? '100%' : `calc(${height} - ${vars.size['44']})` }}
    >
      <div
        className="absolute inset-x-0 overflow-hidden"
        style={{
          top: statusBarOnly ? 0 : `calc(0px - ${vars.size['44']})`,
          transform: offset ? `translateY(calc(${-offset}px * ${vars.searchHeader.domeParallaxRatio}))` : undefined,
          height: appearance === 'dome' ? vars.searchHeader.domeHeight : vars.searchHeader.campaignArtHeight,
        }}
      >
        {imageSrc ? (
          <img alt="" src={imageSrc} className="absolute inset-0 h-full w-full object-cover" />
        ) : appearance === 'dome' ? (
          <img alt="" src={dome} className="absolute max-w-none" style={domeImageStyle} />
        ) : appearance === 'campaign-light' ? (
          <div className="absolute inset-0" style={{ backgroundImage: vars.searchHeader.campaignGradient }} />
        ) : (
          <>
            <img
              alt=""
              src={campaign}
              className="absolute left-0 top-0 w-full"
              style={{ opacity: vars.searchHeader.lightArtOpacity }}
            />
            <div
              className="absolute inset-0"
              style={{ opacity: vars.searchHeader.darkArtOpacity, backgroundImage: vars.searchHeader.redGradient }}
            >
              <div className="absolute overflow-hidden" style={{ ...fireworkLayer, opacity: vars.opacity.mask }}>
                <img alt="" src={fireworks} className="absolute max-w-none" style={fireworkImage} />
              </div>
            </div>
          </>
        )}
      </div>
      {maskProgress > 0 && <div data-part="dome-mask" className="absolute inset-0 bg-card" style={{ opacity: maskProgress }} />}
    </div>
  )
}
