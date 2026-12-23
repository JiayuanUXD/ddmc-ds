import { describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { values } from '@ddmc-ds/tokens'
import { searchHeaderBlock } from '../../src/search-header/index.js'
import { searchTemplate } from '../../src/templates/search/index.js'
import { demoBlockContext } from '../../src/define.js'
import filterImage from '../../../../content/assets/search/filter-all.jpg'
import { DomeMedia } from '../../src/search-header/dome-media.js'

const DEVICE={width:parseFloat(values.layout.screen.width),height:parseFloat(values.layout.screen.height)}
async function fixture(appearance:'plain'|'dome'|'campaign-light'|'campaign-dark', theme:'light'|'dark'='light', withFilters=false) {
  await page.viewport(DEVICE.width,DEVICE.height)
  const header=searchHeaderBlock.render(searchHeaderBlock.props.parse({appearance,view:'mixed',keyword:'酸奶',
    filters:withFilters ? [{key:'jianai',label:'简爱',badgeText:'端午节',image:filterImage},{key:'all',label:'常温/箱装',image:filterImage}] : [],
    selectedFilters:withFilters ? ['jianai'] : [],sort:{key:'relevance',order:'default'}}),demoBlockContext('appearance'))
  const screen=await render(<div data-theme={theme}>{searchTemplate.render({statusBarDensity:'compact',appearance},{header,content:<div style={{minHeight:`calc(${values.layout.screen.height} * 3)`}}>搜索商品</div>},{})}</div>)
  await document.fonts.ready
  await vi.waitFor(()=>expect(screen.container.querySelector('[data-search-header-region="search"]')!.getBoundingClientRect().height).toBe(38))
  return screen
}

describe('搜索穹顶与活动氛围，390标准版',()=>{
  it.each([
    ['dome','light'], ['dome','dark'],
    ['campaign-light','light'], ['campaign-light','dark'],
    ['campaign-dark','light'], ['campaign-dark','dark'],
  ] as const)('%s / %s：上滑恢复搜索描边及普通搜结顶部，深处反向不露出头图',async(appearance,theme)=>{
    const normal=await fixture('plain',theme,true)
    const styles=(container:HTMLElement)=>{
      const field=container.querySelector('[data-ddmc-component="SearchField"]')!
      const input=getComputedStyle(field.children[1]!)
      const status=container.querySelector('[data-part="search-status-surface"]')!
      const term=field.querySelector('[aria-label="清除搜索词"]')!.firstElementChild!
      return {
        input:input.backgroundColor, outline:input.boxShadow,
        term:getComputedStyle(term).backgroundColor,
        background:getComputedStyle(status).backgroundColor,
        ink:getComputedStyle(status.querySelector('span')!).color,
        cart:getComputedStyle(field.querySelector('[aria-label="购物车"]')!).color,
      }
    }
    const expected=styles(normal.container)
    await normal.unmount()
    const s=await fixture(appearance,theme,true)
    const scroller=s.container.querySelector<HTMLElement>('[data-search-scroll]')!
    const status=s.container.querySelector('[data-part="search-status-surface"]')!
    expect(styles(s.container).outline).toBe('none')
    expect(status.querySelector('[data-part="search-header-artwork"]')).not.toBeNull()
    scroller.dispatchEvent(new TouchEvent('touchstart',{bubbles:true}))
    scroller.scrollTop=appearance==='dome'?60:19
    await expect.poll(()=>styles(s.container).outline).not.toBe('none')
    expect(styles(s.container).outline).not.toBe(expected.outline)
    scroller.scrollTop=appearance==='dome'?120:38
    await expect.poll(()=>styles(s.container)).toEqual(expected)
    expect(status.querySelector('[data-part="search-header-artwork"]')).toBeNull()
    scroller.scrollTop=600
    await expect.poll(()=>scroller.scrollTop).toBe(600)
    scroller.scrollTop=520
    await expect.poll(()=>s.container.querySelector('[data-search-header-region="search"]')!.getBoundingClientRect().height).toBe(38)
    expect(styles(s.container)).toEqual(expected)
    expect(status.querySelector('[data-part="search-header-artwork"]')).toBeNull()
    scroller.scrollTop=0
    await expect.poll(()=>styles(s.container).outline).toBe('none')
    expect(status.querySelector('[data-part="search-header-artwork"]')).not.toBeNull()
    scroller.dispatchEvent(new TouchEvent('touchend',{bubbles:true}))
  })
  it.each(['light','dark'] as const)('%s：穹顶结束于202，排序面板保留12px顶角，图片实际加载',async theme=>{
    const s=await fixture('dome',theme)
    const root=s.container.querySelector('[data-search-scroll]')!.parentElement!
    const sort=s.container.querySelector('[data-search-header-region="sort"]')!
    expect(Math.round(sort.getBoundingClientRect().top-root.getBoundingClientRect().top)).toBe(202)
    const panel=sort.parentElement!;expect(getComputedStyle(panel).borderTopLeftRadius).toBe('12px')
    const image=s.container.querySelector<HTMLImageElement>('[data-part="search-header-artwork"] img')!
    await expect.poll(()=>image.complete&&image.naturalWidth>0).toBe(true)
    expect(s.container.querySelector('button[aria-label="开启穹顶声音"]')).toBeNull()
  })
  it.each(['light','dark'] as const)('%s：浅色活动头图的字与状态栏固定深色，输入保持白底无描边',async theme=>{
    const s=await fixture('campaign-light',theme)
    const status=s.container.querySelector('[data-ddmc-component="StatusBar"] span')!
    expect(getComputedStyle(status).color).toBe('rgb(26, 26, 26)')
    const field=s.container.querySelector('[data-ddmc-component="SearchField"]')!
    const input=field.children[1]!;expect(getComputedStyle(input).backgroundColor).toBe('rgb(255, 255, 255)')
    expect(getComputedStyle(input).boxShadow).toBe('none')
    expect(s.getByText('综合').element().getBoundingClientRect().top).toBeLessThan(118)
  })
  it.each(['light','dark'] as const)('%s：深色头图的排序和外部图标反白',async theme=>{
    const s=await fixture('campaign-dark',theme)
    expect(getComputedStyle(s.getByText('综合').element()).color).toBe('rgb(255, 255, 255)')
    const field=s.container.querySelector('[data-ddmc-component="SearchField"]')!
    expect(getComputedStyle(field.querySelector('[aria-label="返回"]')!).color).toBe('rgb(255, 255, 255)')
  })
  it('活动入口只发专属事件，不触发搜索或排序',async()=>{
    const emit=vi.fn();const s=await render(<>{searchHeaderBlock.render(searchHeaderBlock.props.parse({appearance:'dome',view:'mixed',sort:{key:'relevance',order:'default'}}),demoBlockContext('dome',emit))}</>)
    await s.getByRole('button',{name:'查看冰淇淋囤货活动'}).click()
    expect(emit).toHaveBeenCalledExactlyOnceWith('campaignPress')
  })
  it('穹顶拖动时搜索固定、图片跟随、遮罩渐显；未过半松手回退',async()=>{
    const s=await fixture('dome')
    const scroller=s.container.querySelector<HTMLElement>('[data-search-scroll]')!
    const search=s.container.querySelector('[data-search-header-region="search"]')!
    const top=search.getBoundingClientRect().top
    const image=s.container.querySelector<HTMLElement>('[data-part="search-header-artwork"] img')!
    const imageTop=image.getBoundingClientRect().top
    scroller.dispatchEvent(new TouchEvent('touchstart',{bubbles:true}))
    scroller.scrollTop=40
    await vi.waitFor(()=>expect(s.container.querySelector('[data-search-header-region="dome"]')!.getBoundingClientRect().height).toBe(80))
    await new Promise(resolve=>setTimeout(resolve,250))
    expect(scroller.scrollTop).toBe(40)
    expect(search.getBoundingClientRect().top).toBe(top)
    expect(image.getBoundingClientRect().top).toBeCloseTo(imageTop-10)
    expect(search.getBoundingClientRect().height).toBe(38)
    expect(Number((s.container.querySelector('[data-part="dome-mask"]') as HTMLElement).style.opacity)).toBeCloseTo(1/3)
    scroller.dispatchEvent(new TouchEvent('touchend',{bubbles:true}))
    await expect.poll(()=>scroller.scrollTop).toBe(0)
    await expect.poll(()=>s.container.querySelector('[data-search-header-region="dome"]')!.getBoundingClientRect().height).toBe(120)
  })
  it('达到50%松手吸附，深处向上浏览不重新弹出穹顶',async()=>{
    const s=await fixture('dome')
    const scroller=s.container.querySelector<HTMLElement>('[data-search-scroll]')!
    scroller.dispatchEvent(new TouchEvent('touchstart',{bubbles:true}))
    scroller.scrollTop=60
    await vi.waitFor(()=>expect(s.container.querySelector('[data-search-header-region="dome"]')!.getBoundingClientRect().height).toBe(60))
    scroller.dispatchEvent(new TouchEvent('touchend',{bubbles:true}))
    await expect.poll(()=>scroller.scrollTop).toBe(120)
    expect(s.container.querySelector('[data-search-header-region="search"]')!.getBoundingClientRect().height).toBe(38)
    expect(s.container.querySelector('[data-search-header-region="sort"]')!.getBoundingClientRect().height).toBe(36)
    scroller.scrollTop=500
    await vi.waitFor(()=>expect(scroller.scrollTop).toBe(500))
    scroller.scrollTop=480
    await new Promise(resolve=>setTimeout(resolve,250))
    expect(scroller.scrollTop).toBe(480)
    expect(s.container.querySelector('[data-search-header-region="dome"]')!.getBoundingClientRect().height).toBe(0)
  })
  it('普通搜索仍按原顺序收起，向上浏览一起恢复',async()=>{
    const s=await fixture('plain')
    const scroller=s.container.querySelector<HTMLElement>('[data-search-scroll]')!
    scroller.scrollTop=500
    await vi.waitFor(()=>expect(s.container.querySelector('[data-search-header-region="search"]')!.getBoundingClientRect().height).toBe(0))
    scroller.scrollTop=480
    await vi.waitFor(()=>expect(s.container.querySelector('[data-search-header-region="search"]')!.getBoundingClientRect().height).toBe(38))
    expect(s.container.querySelector('[data-search-header-region="sort"]')!.getBoundingClientRect().height).toBe(36)
  })
  it.each(['plain','dome','campaign-light','campaign-dark'] as const)('%s：快筛图渐隐，文字保留，吸顶后可点选',async appearance=>{
    const s=await fixture(appearance,'light',true)
    const scroller=s.container.querySelector<HTMLElement>('[data-search-scroll]')!
    const quick=s.container.querySelector<HTMLElement>('[data-search-header-region="quick"]')!
    const filter=quick.querySelector('label')!
    const widths=()=>Array.from(quick.querySelectorAll('label'),el=>el.offsetWidth)
    const initial=widths()
    const start=appearance==='dome'?120:0
    expect(quick.offsetHeight).toBe(128)
    scroller.dispatchEvent(new TouchEvent('touchstart',{bubbles:true}))
    scroller.scrollTop=start+45
    await expect.poll(()=>quick.offsetHeight).toBe(83)
    expect(getComputedStyle(filter.querySelector('img')!).opacity).toBe('0.5')
    expect(getComputedStyle(filter.querySelector('[data-part="quick-label"]')!).opacity).toBe('1')
    scroller.dispatchEvent(new TouchEvent('touchend',{bubbles:true}))
    await expect.poll(()=>quick.offsetHeight).toBe(38)
    expect(scroller.scrollTop).toBe(start+90)
    expect(filter.offsetHeight).toBe(26)
    expect(widths()).toEqual(initial)
    expect(quick.querySelector('img')).toBeNull()
    expect(quick.textContent).not.toContain('端午节')
    expect(quick.inert).toBe(false)
    expect(getComputedStyle(filter).backgroundColor).toBe('rgb(242, 251, 245)')
    expect(getComputedStyle(quick.querySelectorAll('label')[1]!).boxShadow).toBe('none')
    scroller.scrollTop=600
    await expect.poll(()=>quick.getBoundingClientRect().top-scroller.getBoundingClientRect().top).toBe(0)
    expect(quick.offsetHeight).toBe(38)
    scroller.scrollTop=450
    await expect.poll(()=>quick.getBoundingClientRect().top-scroller.getBoundingClientRect().top).toBe(74)
    expect(quick.offsetHeight).toBe(38)
    scroller.scrollTop=start
    await expect.poll(()=>quick.offsetHeight).toBe(128)
    expect(quick.textContent).toContain('端午节')
  })
  it('真实媒体遵循减少动态效果偏好，音量操作生效且不触发活动点击',async()=>{
    const canvas=document.createElement('canvas');canvas.width=16;canvas.height=16
    const context=canvas.getContext('2d')!;context.fillRect(0,0,16,16)
    const stream=canvas.captureStream(5);const recorder=new MediaRecorder(stream,{mimeType:'video/webm'})
    const chunks:BlobPart[]=[];recorder.ondataavailable=e=>chunks.push(e.data)
    const finished=new Promise<Blob>(resolve=>{recorder.onstop=()=>resolve(new Blob(chunks,{type:'video/webm'}))})
    const started=new Promise<void>(resolve=>{recorder.onstart=()=>resolve()})
    recorder.start();await started
    for(let frame=0;frame<4;frame++) {
      context.fillStyle=frame%2?'white':'black';context.fillRect(0,0,16,16)
      await new Promise(resolve=>setTimeout(resolve,150))
    }
    recorder.stop()
    const url=URL.createObjectURL(await finished)
    try {
      const onPress=vi.fn();const s=await render(<DomeMedia videoSrc={url} onPress={onPress}/>)
      const video=s.container.querySelector('video')!
      await expect.poll(()=>video.readyState).toBeGreaterThanOrEqual(2)
      await expect.poll(()=>video.paused).toBe(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      expect(video.muted).toBe(true)
      await s.getByRole('button',{name:'开启穹顶声音'}).click()
      expect(video.muted).toBe(false)
      await s.getByRole('button',{name:'关闭穹顶声音'}).click()
      expect(video.muted).toBe(true)
      expect(onPress).not.toHaveBeenCalled()
    } finally {URL.revokeObjectURL(url);stream.getTracks().forEach(track=>track.stop())}
  })
  it('无真实视频源不创建音量按钮；媒体加载失败时回退静态展示',async()=>{
    const s=await render(<DomeMedia videoSrc="data:video/webm;base64,broken"/>)
    await vi.waitFor(()=>expect(s.container.querySelector('video')).toBeNull())
    expect(s.container.querySelector('button')).toBeNull()
  })
})
