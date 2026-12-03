import { describe, expect, it } from 'vitest'
import { draftBlockContract, draftBlockDef, draftBlockPropsSchema, isAllowedDraftImageSrc } from '../src/draft-block/draft-block.contract.js'

describe('DraftBlock contract', () => {
  it('合法声明式原语卡片通过校验', () => {
    const res = draftBlockPropsSchema.safeParse({
      title: '拼团倒计时卡片',
      note: '需求讨论：商详页新增 2 人成团提醒',
      surface: 'accent',
      elements: [
        {
          kind: 'row',
          justify: 'between',
          align: 'center',
          children: [
            { kind: 'tag', label: '2人拼团', tone: 'promo' },
            { kind: 'price', value: '19.9', origin: '29.9' },
          ],
        },
        { kind: 'text', content: '距本场结束仅剩 01:28:10，成团立减 10 元', variant: 'body' },
        { kind: 'button', label: '立即开团', variant: 'primary', toastText: '已发起拼团' },
      ],
    })
    expect(res.success).toBe(true)
  })

  it('拦截超过 3 层嵌套的容器', () => {
    const deep = {
      kind: 'stack',
      children: [{ kind: 'stack', children: [{ kind: 'stack', children: [{ kind: 'stack', children: [{ kind: 'text', content: '太深了' }] }] }] }],
    }
    const res = draftBlockPropsSchema.safeParse({ title: '深嵌套', surface: 'card', elements: [deep] })
    expect(res.success).toBe(false)
  })

  it('拦截整块元素总数超过 24 个的配置', () => {
    const many = Array.from({ length: 10 }, (_, i) => ({
      kind: 'row',
      children: [
        { kind: 'text', content: `a${i}` },
        { kind: 'text', content: `b${i}` },
      ],
    }))
    const res = draftBlockPropsSchema.safeParse({ title: '过多元素', surface: 'card', elements: many })
    expect(res.success).toBe(false)
  })

  it('拦截非法外链图片，放行 /ddmc-assets/ 与白名单上传图', () => {
    const bad = draftBlockPropsSchema.safeParse({
      title: '外链图',
      surface: 'card',
      elements: [{ kind: 'image', src: 'https://evil.example.com/x.png', alt: 'bad' }],
    })
    expect(bad.success).toBe(false)

    const goodAsset = draftBlockPropsSchema.safeParse({
      title: '内置图',
      surface: 'card',
      elements: [{ kind: 'image', src: '/ddmc-assets/home/hero-bg.jpg', alt: 'ok' }],
    })
    expect(goodAsset.success).toBe(true)

    const goodUpload = draftBlockPropsSchema.safeParse({
      title: '上传图',
      surface: 'card',
      elements: [{ kind: 'image', src: 'https://abc.supabase.co/storage/v1/object/public/proposal-images/u1/pic.png', alt: 'ok' }],
    })
    expect(goodUpload.success).toBe(true)

    expect(isAllowedDraftImageSrc('/ddmc-assets/../secret.png')).toBe(false)
    expect(isAllowedDraftImageSrc('http://abc.supabase.co/storage/v1/object/public/proposal-images/u1/pic.png')).toBe(false)
  })

  it('draftBlockDef 与 draftBlockContract 同步约束深度/总数上限且可生成 jsonSchema', () => {
    expect(draftBlockDef.name).toBe('DraftBlock')
    expect(draftBlockDef.slots).toEqual(['content', 'footer'])
    expect(draftBlockContract.name).toBe('DraftBlock')
    expect(draftBlockContract.jsonSchema).toBeTruthy()
    const deep = {
      kind: 'stack',
      children: [{ kind: 'stack', children: [{ kind: 'stack', children: [{ kind: 'stack', children: [{ kind: 'text', content: '太深了' }] }] }] }],
    }
    expect(draftBlockContract.props.safeParse({ title: '深嵌套', surface: 'card', elements: [deep] }).success).toBe(false)
  })
})
