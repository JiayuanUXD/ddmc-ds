import { vars } from '@ddmc-ds/tokens'
import { Icon, Pressable } from '@ddmc-ds/ui'
import type { Demo } from '@ddmc-ds/ui'
import { defineBlock, demoBlockContext } from '../define.js'
import { productGalleryDef } from './product-gallery.contract.js'
import radishMain from './radish-main.jpg'
import radishThumbnail from './radish-thumbnail.jpg'

// Figma 主图上下压暗渐变（25708:142881）的简化重制：ddds 原本是两条独立的斜向渐变叠加
// （178.04deg 与 176.21deg，四个不同的停靠点），这里合并成一条竖直四段渐变，视觉效果等价
// （顶部压暗、中段透明、底部再压暗，让锚点胶囊贴在浅色照片上时仍然可读），颜色全部来自组件值。
const scrim = [
  `linear-gradient(to bottom, ${vars.productGallery.scrimTop} 13%`,
  `transparent 34%`,
  `transparent 69%`,
  `${vars.productGallery.scrimBottom} 84%)`,
].join(', ')
// 底部渐隐到页面底色，供主图与下方白色信息卡的接缝更柔和
const fade = `linear-gradient(to bottom, transparent, ${vars.color.bg.page})`

export const productGalleryBlock = defineBlock({
  ...productGalleryDef,
  render: (props, ctx) => {
    const heroImage = props.images[0]
    return (
      <div className="relative aspect-square w-full overflow-hidden">
        {/* Figma 裁切：图片高 136.85%、上移 26.08%（百分比不属于写死尺寸，token-lint 允许） */}
        <img src={heroImage} alt="商品主图" className="absolute left-0 w-full object-cover" style={{ top: '-26.08%', height: '136.85%' }} />
        <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: scrim }} />
        <div className="pointer-events-none absolute inset-x-0 bottom-0" style={{ height: vars.productGallery.fadeHeight, backgroundImage: fade }} />
        <div className="absolute right-9 bottom-6 flex items-center gap-6">
          {props.anchors.length > 0 && (
            <div className="flex h-20 items-center gap-9 rounded-full px-9 backdrop-blur-glass" style={{ background: vars.productGallery.pillBg }}>
              {props.anchors.map((anchor, i) => (
                <Pressable
                  key={`${i}-${anchor.label}`}
                  onPress={() => ctx.emit('anchorPress', { anchor: anchor.label })}
                  className={
                    anchor.active
                      ? 'type-standard-11 flex items-center rounded-full px-9 py-3 whitespace-nowrap text-inverse'
                      : 'type-standard-11 whitespace-nowrap text-inverse'
                  }
                  style={anchor.active ? { background: vars.productGallery.pillSelectedBg } : undefined}
                >
                  {anchor.active && props.totalCount ? `${anchor.label}1/${props.totalCount}` : anchor.label}
                </Pressable>
              ))}
            </div>
          )}
          {props.careGuide && (
            <Pressable
              onPress={() => ctx.emit('careGuidePress')}
              className="type-standard-11 flex h-20 items-center gap-1 rounded-full pl-9 pr-4 whitespace-nowrap text-inverse backdrop-blur-glass"
              style={{ background: vars.productGallery.pillBg }}
            >
              {props.careGuide}
              <Icon name="Right 2" size={12} className="icon-inverse" />
            </Pressable>
          )}
        </div>
      </div>
    )
  },
})

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（带锚点与养护手册）',
    render: () =>
      productGalleryBlock.render(
        {
          images: [radishMain, radishThumbnail],
          totalCount: 6,
          anchors: [{ label: '图片', active: true }, { label: '视频' }],
          careGuide: '养护手册',
        },
        demoBlockContext('product-gallery-demo'),
      ),
  },
  {
    name: 'minimal',
    label: '仅主图（无锚点）',
    render: () => productGalleryBlock.render({ images: [radishMain], anchors: [] }, demoBlockContext('product-gallery-minimal')),
  },
]
