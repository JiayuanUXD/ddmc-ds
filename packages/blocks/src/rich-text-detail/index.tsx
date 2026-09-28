import { vars } from '@ddmc-ds/tokens'
import { ProductInfoList } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
import { richTextDetailDef } from './rich-text-detail.contract.js'

export const richTextDetailBlock = defineBlock({
  ...richTextDetailDef,
  render: (props, ctx) => {
    const imagePress = ctx.handler('imagePress')

    return (
      <div
        style={{
          marginTop: vars.space['9'],
          borderRadius: vars.radius['12'],
          overflow: 'hidden',
          background: vars.color.bg.card,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <ProductInfoList title={props.title} rows={props.rows} />
        {props.detailImages.map((src, i) => (
          <img
            key={`${src}-${i}`}
            src={src}
            alt={`商品详情图 ${i + 1}`}
            role={imagePress ? 'button' : undefined}
            tabIndex={imagePress ? 0 : undefined}
            onClick={imagePress && (() => imagePress({ index: i, url: src }))}
            onKeyDown={
              imagePress
                ? (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      imagePress({ index: i, url: src })
                    }
                  }
                : undefined
            }
            style={{
              display: 'block',
              width: '100%',
              height: 'auto',
              cursor: imagePress ? 'pointer' : undefined,
            }}
          />
        ))}
      </div>
    )
  },
})
