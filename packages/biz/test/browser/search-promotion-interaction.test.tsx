import { describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { Input } from '@ddmc-ds/ui'
import {vars} from '@ddmc-ds/tokens'
import { SearchField } from '../../src/search-field/SearchField.js'
import { SearchPromotionCard } from '../../src/search-promotion-card/SearchPromotionCard.js'
import { searchCarouselExamples } from '../../src/search-demo-data.js'

describe('商品搜索本轮修订', () => {
  it('搜索清除使用面性图标，清空后保持焦点；普通Input仍使用线性版本', async () => {
    const onChange = vi.fn()
    const screen = await render(<><SearchField mode="editing" defaultValue="酸奶" onChange={onChange}/><Input defaultValue="备注" aria-label="备注"/></>)
    const clear = screen.container.querySelector('[data-ddmc-component="SearchField"] button[aria-label="清除"]') as HTMLButtonElement
    expect(clear.querySelector('path[fill-rule="evenodd"]')).not.toBeNull()
    expect(clear.querySelector('[stroke="currentColor"]')).toBeNull()
    expect(screen.container.querySelector('input[aria-label="备注"]')?.parentElement?.querySelector('rect[stroke="currentColor"]')).not.toBeNull()
    clear.click()
    await expect.poll(() => (screen.container.querySelector('input[aria-label="搜索关键词"]') as HTMLInputElement).value).toBe('')
    expect(document.activeElement?.getAttribute('aria-label')).toBe('搜索关键词')
    expect(onChange).toHaveBeenLastCalledWith({value:''})
  })

  it('窄卡按3件成页，页数对应指示点，方向键在首尾循环', async () => {
    const screen = await render(<SearchPromotionCard products={searchCarouselExamples} onCartPress={()=>{}}/>)
    const slides = screen.container.querySelectorAll('[aria-roledescription="slide"]')
    expect(slides.length).toBe(3)
    for(const slide of slides)expect(slide.querySelectorAll('[data-ddmc-component="SearchProductCard"]').length).toBe(3)
    expect(screen.container.querySelector('.adm-page-indicator')).toBeNull()
    const viewport = screen.container.querySelector('div[aria-label="活动商品轮播"]')!
    const press = (key:string) => viewport.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}))
    const label = () => screen.container.querySelector('[aria-label$="组商品"]')?.getAttribute('aria-label')
    expect(label()).toBe('第1组，共3组商品')
    for(const group of [2,3,1]){
      press('ArrowRight')
      await expect.poll(label).toBe(`第${group}组，共3组商品`)
    }
    press('ArrowLeft')
    await expect.poll(label).toBe('第3组，共3组商品')
  })

  it('不足整页不重复填充；单页与静态卡不显示分页指示器', async () => {
    const screen = await render(<SearchPromotionCard products={searchCarouselExamples.slice(0,4)}/>)
    expect(screen.container.querySelectorAll('[aria-roledescription="slide"]')[1]?.querySelectorAll('[data-ddmc-component="SearchProductCard"]').length).toBe(1)
    await screen.rerender(<SearchPromotionCard products={searchCarouselExamples.slice(0,3)}/>)
    expect(screen.container.querySelector('[aria-label$="组商品"]')).toBeNull()
    await screen.rerender(<SearchPromotionCard content="static" products={searchCarouselExamples}/>)
    expect(screen.container.querySelector('[data-ddmc-component="Swiper"]')).toBeNull()
    expect(screen.container.querySelectorAll('[data-ddmc-component="SearchProductCard"]').length).toBe(3)
  })

  it('横向列表固定商品图宽并露出下一件，键盘同样循环', async () => {
    const screen = await render(<div style={{width:vars.layout.screen.width}}><SearchPromotionCard layout="list" products={searchCarouselExamples}/></div>)
    const image = screen.container.querySelector('[data-ddmc-component="SearchProductCard"] img')!
    await expect.poll(()=>image.getBoundingClientRect().width).toBeCloseTo(108,0)
    const viewport=screen.container.querySelector('div[aria-label="活动商品轮播"]')!
    viewport.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true,cancelable:true}))
    await expect.poll(()=>screen.container.querySelector('.adm-swiper-slide-active [aria-roledescription="slide"]')?.getAttribute('aria-label')).toBe('第 9 张，共 9 张')
    viewport.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}))
    await expect.poll(()=>screen.container.querySelector('.adm-swiper-slide-active [aria-roledescription="slide"]')?.getAttribute('aria-label')).toBe('第 1 张，共 9 张')
  })
})

 describe('促销轮播的数量和等高约束', () => {
  const overflowProducts = [...searchCarouselExamples, ...searchCarouselExamples.slice(0,3).map(p=>({...p,key:p.key+'-overflow'}))]
  it.each(['card','list'] as const)('%s 最多渲染前9件，多余商品不进入轮播', async layout => {
    const screen = await render(<div style={{width:vars.layout.screen.width}}><SearchPromotionCard layout={layout} products={overflowProducts}/></div>)
    expect(screen.container.querySelectorAll('[data-ddmc-component="SearchProductCard"]').length).toBe(9)
    const slides=screen.container.querySelectorAll('[aria-roledescription="slide"]')
    expect(slides.length).toBe(layout==='card'?3:9)
  })
  it.each(['exchange','multi-buy','bundle'] as const)('%s 横排商品无论是否带原价、标题是否换行都保持等高', async kind => {
    const screen = await render(<div style={{width:vars.layout.screen.width}}><SearchPromotionCard layout="list" kind={kind} products={overflowProducts}/></div>)
    const cards=[...screen.container.querySelectorAll('[data-ddmc-component="SearchProductCard"]')]
    await expect.poll(()=>Math.max(...cards.map(c=>c.getBoundingClientRect().height))-Math.min(...cards.map(c=>c.getBoundingClientRect().height))).toBeLessThan(1)
    const bottoms=cards.map(c=>c.getBoundingClientRect().bottom)
    expect(Math.max(...bottoms)-Math.min(...bottoms)).toBeLessThan(1)
  })
  it('连续有效手势使用起点页码，不等待前一段动画结束也逐页循环', async () => {
    const screen = await render(<SearchPromotionCard products={searchCarouselExamples}/>)
    const region=screen.container.querySelector('[aria-roledescription="carousel"]')!
    const label=()=>screen.container.querySelector('[aria-label$="组商品"]')?.getAttribute('aria-label')
    for(let i=1;i<=12;i++){
      region.dispatchEvent(new PointerEvent('pointerdown',{pointerId:1,isPrimary:true,button:0,clientX:160,clientY:40,bubbles:true}))
      window.dispatchEvent(new PointerEvent('pointerup',{pointerId:1,isPrimary:true,button:0,clientX:20,clientY:40,bubbles:true}))
      await expect.poll(label).toBe(`第${i%3+1}组，共3组商品`)
    }
  })
 })
