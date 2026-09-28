import { describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import { DingdongFeatures } from '../../src/dingdong-features/DingdongFeatures.js'

const mockTiles = [
  { label: '有机蔬菜', image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=120' },
  { label: '黑猪鲜肉', image: 'https://images.unsplash.com/photo-1587593810167-a84920ea0781?w=120' },
  { label: '深海鱼虾', image: 'https://images.unsplash.com/photo-1534483509719-3feaee7c30da?w=120' },
]

describe('DingdongFeatures 渲染与交互', () => {
  it('正确渲染标题 Logo、活动入口与瓷片列表', async () => {
    const screen = await render(
      <DingdongFeatures activityText="天天赢免单" tiles={mockTiles} />,
    )
    expect(screen.container.textContent).toContain('天天赢免单')
    expect(screen.container.textContent).toContain('有机蔬菜')
    expect(screen.container.textContent).toContain('黑猪鲜肉')
    expect(screen.container.textContent).toContain('深海鱼虾')
  })

  it('点击活动入口按钮触发 onActivityPress 回调', async () => {
    const onActivityPress = vi.fn()
    const screen = await render(
      <DingdongFeatures
        activityText="天天赢免单"
        tiles={mockTiles}
        onActivityPress={onActivityPress}
      />,
    )
    await screen.getByRole('button', { name: '天天赢免单' }).click()
    expect(onActivityPress).toHaveBeenCalledTimes(1)
    expect(onActivityPress).toHaveBeenCalledWith({})
  })

  it('点击瓷片触发 onTilePress 回调（单对象参数）', async () => {
    const onTilePress = vi.fn()
    const screen = await render(
      <DingdongFeatures
        tiles={mockTiles}
        onTilePress={onTilePress}
      />,
    )
    await screen.getByRole('button', { name: '有机蔬菜' }).click()
    expect(onTilePress).toHaveBeenCalledTimes(1)
    expect(onTilePress).toHaveBeenCalledWith({ label: '有机蔬菜' })
  })

  it('支持键盘 Tab 聚焦并通过 Enter 激活活动入口', async () => {
    const onActivityPress = vi.fn()
    await render(
      <DingdongFeatures
        activityText="天天赢免单"
        tiles={mockTiles}
        onActivityPress={onActivityPress}
      />,
    )
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    expect(onActivityPress).toHaveBeenCalledTimes(1)
  })
})
