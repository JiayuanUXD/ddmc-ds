import { describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { ProductInfoList } from '../../src/product-info-list/ProductInfoList.js'

const mockRows = [
  {
    name: '生产日期',
    values: [{ text: '2022年12月01日', remark: '时间以实物为准' }],
  },
  {
    name: '保质期',
    values: [{ text: '5天' }],
  },
  {
    name: '产地',
    values: [
      { text: '海口市', remark: '原料产地', description: '具体产地以实际购买商品批次为准' },
      { text: '上海市', remark: '加工产地', description: '具体产地以实际购买商品批次为准' },
    ],
  },
]

describe('ProductInfoList 渲染', () => {
  it('正确渲染标题和各参数行的名称与值', async () => {
    const screen = await render(
      <ProductInfoList title="商品详情参数" rows={mockRows} />,
    )
    expect(screen.container.textContent).toContain('商品详情参数')
    expect(screen.container.textContent).toContain('生产日期')
    expect(screen.container.textContent).toContain('2022年12月01日')
    expect(screen.container.textContent).toContain('保质期')
    expect(screen.container.textContent).toContain('5天')
    expect(screen.container.textContent).toContain('产地')
    expect(screen.container.textContent).toContain('海口市')
    expect(screen.container.textContent).toContain('上海市')
  })

  it('自动为备注添加全角括号', async () => {
    const screen = await render(<ProductInfoList rows={mockRows} />)
    expect(screen.container.textContent).toContain('（时间以实物为准）')
    expect(screen.container.textContent).toContain('（原料产地）')
  })

  it('正确渲染值下方的说明文字', async () => {
    const screen = await render(<ProductInfoList rows={mockRows} />)
    expect(screen.container.textContent).toContain('具体产地以实际购买商品批次为准')
  })

  it('分隔虚线颜色精准还原（C2）：#E6E6E6 (black10)', async () => {
    const screen = await render(
      <ProductInfoList title="商品详情参数" rows={mockRows} />
    )
    const header = screen.container.querySelector('div[style*="border-bottom"]') as HTMLElement
    expect(header).not.toBeNull()
    const style = window.getComputedStyle(header)
    expect(style.borderBottomColor).toBe('rgb(230, 230, 230)')
  })
})
