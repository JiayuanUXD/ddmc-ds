import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { draftBlockContract, draftBlockDef, draftBlockPropsSchema, isAllowedDraftImageSrc } from '../src/draft-block/draft-block.contract.js'
import { DraftBlock } from '../src/draft-block/index.js'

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
    expect(isAllowedDraftImageSrc('/ddmc-assets/%2e%2e/secret.png')).toBe(false)
    expect(isAllowedDraftImageSrc('/ddmc-assets/..%2fsecret.png')).toBe(false)
    expect(isAllowedDraftImageSrc('/ddmc-assets/..\\secret.png')).toBe(false)
    expect(isAllowedDraftImageSrc('/ddmc-assets/home/hero%5cv2.jpg')).toBe(false)
    expect(isAllowedDraftImageSrc('/ddmc-assets/')).toBe(false)
    expect(isAllowedDraftImageSrc('/ddmc-assets/home/hero..v2.jpg')).toBe(true)
    expect(isAllowedDraftImageSrc('http://abc.supabase.co/storage/v1/object/public/proposal-images/u1/pic.png')).toBe(false)
    expect(isAllowedDraftImageSrc('https://proj.supabase.co/storage/v1/object/public/proposal-images/..%2fother/secret.png')).toBe(false)
    expect(isAllowedDraftImageSrc('https://proj.supabase.co/storage/v1/object/public/proposal-images/')).toBe(false)
    expect(isAllowedDraftImageSrc('https://evil.invalid/proxy/storage/v1/object/public/proposal-images/x.png')).toBe(false)
  })

  it('深度恰好为 3、总元素恰好为 24 时通过校验', () => {
    // 根元素为第 1 层 stack (1) -> 第 2 层 row (1) -> 第 3 层 text (1)，深度恰好 3
    // 8 组 [stack(1) + row(1) + text(1)] = 24 个元素
    const elements = Array.from({ length: 8 }, (_, i) => ({
      kind: 'stack',
      children: [{ kind: 'row', children: [{ kind: 'text', content: `item-${i}` }] }],
    }))
    const res = draftBlockPropsSchema.safeParse({ title: '边界通过', surface: 'card', elements })
    expect(res.success).toBe(true)
  })

  it('toastText 仅包含空白字符时经 schema trim 后渲染为非交互 <span>', () => {
    const parsed = draftBlockPropsSchema.parse({
      title: '空白提示按钮',
      surface: 'card',
      elements: [{ kind: 'button', label: '查看', variant: 'primary', toastText: '   ' }],
    })
    const html = renderToStaticMarkup(
      DraftBlock.render(parsed, { id: 'draft-blank-toast', emit: () => {}, handler: () => undefined }),
    )
    expect(html).toContain('<span')
    expect(html).not.toContain('<button')

    // 即使绕过 schema 直接传入空白 toastText，render 也回退为非交互 <span>
    const rawHtml = renderToStaticMarkup(
      DraftBlock.render(
        {
          title: '空白提示按钮',
          surface: 'card',
          elements: [{ kind: 'button', label: '查看', variant: 'primary', toastText: '  \t ' }],
        },
        { id: 'draft-blank-toast-raw', emit: () => {}, handler: () => undefined },
      ),
    )
    expect(rawHtml).toContain('<span')
    expect(rawHtml).not.toContain('<button')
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
