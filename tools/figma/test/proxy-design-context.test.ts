import { describe, expect, it } from 'vitest'
import { colorKey, colorValue } from '../src/color.js'
import { parseDesignContext } from '../src/proxy/design-context.js'
import type { FigmaNode } from '../src/types.js'

/** 按 id 在整棵树（含子孙）里查找节点，方便断言深层节点 */
function find(nodes: FigmaNode[], id: string): FigmaNode | undefined {
  for (const node of nodes) {
    if (node.id === id) return node
    const hit = node.children && find(node.children, id)
    if (hit) return hit
  }
  return undefined
}

/** 取节点某个 fill/stroke 的颜色键（#RRGGBB 或 #RRGGBB@alpha），方便与字面量比较 */
function fillKey(node: FigmaNode | undefined, index = 0): string | undefined {
  const paint = node?.fills?.[index]
  return paint?.color && colorKey(colorValue(paint.color, paint.opacity ?? 1))
}

describe('parseDesignContext', () => {
  // 摘自 022-25708-143133-agent-a397ac.txt（常见问题楼层标题文字）
  it('还原独立的文字叶子节点：字族、字重、字号、行高、颜色', () => {
    const text = `
      <p className="font-['PingFang_SC:Medium'] leading-[18px] relative shrink-0 text-[#1a1a1a] text-[16px]" data-node-id="25708:143136">
        常见问题
      </p>
    `
    const [node] = parseDesignContext(text, '022.txt')
    expect(node.id).toBe('25708:143136')
    expect(node.type).toBe('TEXT')
    expect(node.style).toMatchObject({ fontFamily: 'PingFang SC', fontWeight: 500, fontSize: 16, lineHeightPx: 18 })
    expect(fillKey(node)).toBe('#1A1A1A')
  })

  // 摘自 022-25708-143133-agent-a397ac.txt（常见问题楼层的外层卡片）
  it('还原容器节点：背景色、自动布局方向、间距、内边距、圆角；size-full 等非像素值跳过', () => {
    const text = `
      <div className="bg-white content-stretch flex flex-col gap-[12px] items-start overflow-clip pb-[12px] pt-[18px] px-[9px] relative rounded-[12px] size-full" data-node-id="25708:143133" data-name="常见问题">
      </div>
    `
    const [node] = parseDesignContext(text, '022.txt')
    expect(node.name).toBe('常见问题')
    expect(node.type).toBe('FRAME')
    expect(fillKey(node)).toBe('#FFFFFF')
    expect(node.layoutMode).toBe('VERTICAL')
    expect(node.itemSpacing).toBe(12)
    expect(node.paddingTop).toBe(18)
    expect(node.paddingBottom).toBe(12)
    expect(node.paddingLeft).toBe(9)
    expect(node.paddingRight).toBe(9)
    expect(node.cornerRadius).toBe(12)
    expect(node.absoluteBoundingBox).toBeUndefined()
  })

  // 摘自 022-25708-143133-agent-a397ac.txt（问题标签：圆角背景 + 内部文字用 flex 居中的写法）
  it('把没有 data-node-id 的内层 <p> 的文字与真实行高，合并到最近的有 id 的祖先节点上', () => {
    const text = `
      <div className="bg-[#ffb51c] content-stretch flex flex-col items-center justify-center py-[3px] relative rounded-[4px] shrink-0 size-[16px]" data-node-id="25708:143141" data-name="问题标签">
        <div className="[word-break:break-word] flex flex-col font-['PingFang_SC:Medium'] justify-center leading-[0] not-italic relative shrink-0 text-[10px] text-white whitespace-nowrap" data-node-id="25708:143142">
          <p className="leading-[12px]">问</p>
        </div>
      </div>
    `
    const [root] = parseDesignContext(text, '022.txt')
    expect(root.cornerRadius).toBe(4)
    expect(root.absoluteBoundingBox).toMatchObject({ width: 16, height: 16 })
    expect(root.paddingTop).toBe(3)
    expect(root.paddingBottom).toBe(3)

    const label = find(root.children ?? [], '25708:143142')
    expect(label?.type).toBe('TEXT')
    // 外层自己的 class 写了 leading-[0]（占位复位值），真正的行高在没有 id 的内层 <p> 上，应该被合并覆盖
    expect(label?.style).toMatchObject({ fontFamily: 'PingFang SC', fontWeight: 500, fontSize: 10, lineHeightPx: 12 })
    expect(fillKey(label)).toBe('#FFFFFF')
  })

  // 摘自 019-18716-9848-agent-a397ac.txt（Vega 品控溯源卡片头）
  it('还原描边、双层渐变背景（含负角度归一化）、字距；text-[transparent] 不产生实色文字填充', () => {
    const text = `
      <div className="border-[0.5px] border-solid border-white content-stretch flex flex-col gap-[10px] items-center justify-center overflow-clip pb-[12px] pt-[14px] px-[9px] relative rounded-[12px] size-full" data-node-id="25708:142952" style={{ backgroundImage: "linear-gradient(90deg, rgba(255, 255, 255, 0.4) 0%, rgba(255, 255, 255, 0.4) 100%), linear-gradient(-88.62111164767063deg, rgb(236, 254, 243) 31.842%, rgb(217, 249, 229) 101.68%)" }} data-name="Vega">
        <div className="content-stretch flex gap-[6px] items-end relative shrink-0 w-full" data-node-id="25708:142953">
          <p className="[word-break:break-word] bg-clip-text flex-[1_0_0] font-['Alimama_FangYuanTi_VF:Bold-Round'] leading-[18px] min-w-px not-italic relative text-[13px] text-[transparent] tracking-[0.6px]" data-node-id="25708:142955" style={{ backgroundImage: "linear-gradient(90deg, rgba(0, 0, 0, 0.6) 0%, rgba(0, 0, 0, 0.6) 100%), linear-gradient(90deg, rgb(0, 123, 64) 0%, rgb(0, 146, 76) 100%)" }}>
            叮咚品控 安心溯源
          </p>
        </div>
      </div>
    `
    const [root] = parseDesignContext(text, '019.txt')
    expect(root.strokeWeight).toBe(0.5)
    expect(fillKey({ ...root, fills: root.strokes } as FigmaNode)).toBe('#FFFFFF')
    expect(root.itemSpacing).toBe(10)
    expect(root.fills).toHaveLength(2)
    expect(root.fills?.[0].type).toBe('GRADIENT_LINEAR')
    expect(root.fills?.[0].gradientStops?.map((s) => s.position)).toEqual([0, 1])
    expect(root.fills?.[1].type).toBe('GRADIENT_LINEAR')

    const title = find(root.children ?? [], '25708:142955')
    expect(title?.type).toBe('TEXT')
    expect(title?.style).toMatchObject({ fontFamily: 'Alimama FangYuanTi VF', fontWeight: 700, fontSize: 13, letterSpacing: 0.6 })
    // text-[transparent] 不应该产生一条纯色文字填充；真正可见的颜色来自 style 的渐变
    expect(title?.fills?.every((p) => p.type !== 'SOLID')).toBe(true)
    expect(title?.fills?.[0].type).toBe('GRADIENT_LINEAR')
  })

  // 摘自 048-23635-8904-agent-aade49.txt（商品图三宫格圆角、size 简写、className={className || "..."} 写法）
  it('支持 className={className || "..."} 写法；分角圆角；size-[Npx] 同时设置宽高', () => {
    const text = `
      <div className={className || "relative rounded-tl-[9px] rounded-tr-[9px] size-[120px]"} data-node-id="23635:8953" data-name="商品图-三">
      </div>
    `
    const [node] = parseDesignContext(text, '048.txt')
    expect(node.rectangleCornerRadii).toEqual([9, 9, 0, 0])
    expect(node.absoluteBoundingBox).toMatchObject({ width: 120, height: 120 })
  })

  // 摘自 019-18716-9848-agent-a397ac.txt（关联推荐 subtab 未选中下划线，自闭合标签）
  it('支持自闭合标签与 opacity-0', () => {
    const text = `<div className="bg-[#00b740] h-[3px] opacity-0 relative rounded-[1.688px] shrink-0 w-[33px]" data-node-id="25708:143266" data-name="下划线" />`
    const [node] = parseDesignContext(text, '019.txt')
    expect(node.opacity).toBe(0)
    expect(node.absoluteBoundingBox).toMatchObject({ width: 33, height: 3 })
    expect(node.cornerRadius).toBe(1.69)
  })

  // 摘自 042-18716-9979-agent-aade49.txt:67（营养规格）与 058-18716-9531-agent-afba1f.txt:41（评价区域标题）：
  // Tailwind 的裸关键字 `-px` 固定表示 1px，不是 `[Npx]` 也不是 `-0`，此前两种写法都没有覆盖到它
  it('裸关键字 p-px / gap-px 应记为 1px，不能被静默丢弃', () => {
    const p = parseDesignContext(
      `<div className="bg-[#f8f8f9] content-stretch flex items-center justify-end p-px relative rounded-[13px] shrink-0" data-node-id="25708:143047" data-name="营养规格"></div>`,
      '042.txt',
    )[0]
    expect(p.paddingLeft).toBe(1)
    expect(p.paddingRight).toBe(1)
    expect(p.paddingTop).toBe(1)
    expect(p.paddingBottom).toBe(1)

    const gap = parseDesignContext(
      `<div className="content-stretch flex gap-px items-center relative shrink-0 w-[339px]" data-node-id="25708:143099" data-name="标题"></div>`,
      '058.txt',
    )[0]
    expect(gap.itemSpacing).toBe(1)
    expect(gap.counterAxisSpacing).toBe(1)
  })

  // 摘自 058-18716-9531-agent-afba1f.txt:114：同一个节点上 pb-[2px] 与 pt-px 并存，pt-px 不应该被漏掉
  it('单侧内边距 pt-px 与 pb-[Npx] 同时出现时都要生效', () => {
    const text = `<div className="bg-[#fef2e5] content-stretch flex gap-[2px] items-center pb-[2px] pt-px px-[3px] relative rounded-[3px] shrink-0" data-node-id="25708:143120" data-name="标签"></div>`
    const [node] = parseDesignContext(text, '058.txt')
    expect(node.paddingBottom).toBe(2)
    expect(node.paddingTop).toBe(1)
    expect(node.paddingLeft).toBe(3)
    expect(node.paddingRight).toBe(3)
  })

  // 摘自 061-25708-143149-agent-afba1f.txt:42（榜单横幅）：py-px 同时设置上下内边距
  it('py-px 同时设置 paddingTop 与 paddingBottom 为 1', () => {
    const text = `<div className="bg-[#ffdbb4] content-stretch flex h-[14px] items-center px-[2px] py-px relative rounded-[3px] shrink-0" data-node-id="25708:143163" data-name="榜单横幅"></div>`
    const [node] = parseDesignContext(text, '061.txt')
    expect(node.paddingTop).toBe(1)
    expect(node.paddingBottom).toBe(1)
    expect(node.paddingLeft).toBe(2)
    expect(node.paddingRight).toBe(2)
  })

  // 摘自 048-23635-8904-agent-aade49.txt:409：裸关键字 -0 此前是「匹配了但解析不出值」的死代码，顺带修正
  it('裸关键字 gap-y-0 能正确解析为 0（虽然 0 不会产生取值，但字段本身应该被设对）', () => {
    const text = `<div className="content-start flex flex-wrap gap-y-0 items-start pb-[6px] pt-[12px] relative shrink-0 w-[357px]" data-node-id="25708:143267" data-name="商卡组"></div>`
    const [node] = parseDesignContext(text, '048.txt')
    expect(node.counterAxisSpacing).toBe(0)
  })

  // 摘自 061-25708-143149-agent-afba1f.txt（灵魂菜谱封面文字投影）
  it('还原 text-shadow 效果；leading-[normal] 时行高记为 auto', () => {
    const text = `<p className="[word-break:break-word] col-1 font-['zihunbudingti:Regular'] leading-[normal] ml-[73px] mt-[98px] not-italic relative row-1 text-[24px] text-shadow-[0px_2px_0px_#c14500] text-white whitespace-nowrap" data-node-id="25708:143169">
      原汁原味 超鲜！
    </p>`
    const [node] = parseDesignContext(text, '061.txt')
    expect(node.type).toBe('TEXT')
    expect(node.style).toMatchObject({ fontFamily: 'zihunbudingti', fontWeight: 400, fontSize: 24 })
    expect(node.style?.lineHeightPx).toBeUndefined()
    expect(node.effects).toHaveLength(1)
    expect(node.effects?.[0]).toMatchObject({ type: 'DROP_SHADOW', offset: { x: 0, y: 2 }, radius: 0, spread: 0 })
    expect(colorKey(colorValue(node.effects![0].color!, 1))).toBe('#C14500')
  })

  // 摘自 042-18716-9979-agent-aade49.txt（配料干净徽标右侧的渐隐效果，自闭合标签）
  it('支持 class 写法的渐变（bg-gradient-to-X + from-/to-[...]，没有内联 style 时）', () => {
    const text = `<div className="bg-gradient-to-l col-1 from-[#fafafc] h-[108px] ml-[299px] mt-0 relative row-1 to-[rgba(250,250,252,0)] w-[40px]" data-node-id="25708:143085" data-name="右侧渐变" />`
    const [node] = parseDesignContext(text, '042.txt')
    expect(node.fills).toHaveLength(1)
    const gradient = node.fills![0]
    expect(gradient.type).toBe('GRADIENT_LINEAR')
    expect(gradient.gradientStops).toHaveLength(2)
    expect(gradient.gradientStops![1].color.a).toBe(0)
  })

  it('gap-x-/gap-y-[…] 按主轴、交叉轴分别映射到 itemSpacing / counterAxisSpacing', () => {
    const text = `<div className="flex flex-wrap gap-x-[8px] gap-y-[6px]" data-node-id="1:100"></div>`
    const [node] = parseDesignContext(text, 'x.txt')
    // 水平方向（没有 flex-col）：主轴是 x，交叉轴是 y
    expect(node.itemSpacing).toBe(8)
    expect(node.counterAxisSpacing).toBe(6)
  })

  it('var(--token, 兜底值) 取不到变量表时，退回兜底值并标记已绑定变量', () => {
    // 设计上下文样本里未见真实用例；按方案要求兜底实现，用构造的类名验证
    const text = `<div className="bg-[var(--brand-color,#ff3133)] p-[var(--space-md,12px)]" data-node-id="1:200"></div>`
    const [node] = parseDesignContext(text, 'x.txt')
    expect(fillKey(node)).toBe('#FF3133')
    expect(node.fills?.[0].boundVariables?.color).toBeTruthy()
    expect(node.paddingLeft).toBe(12)
  })

  it('data-name 缺失时用 data-node-id 兜底，避免报告里出现空名字', () => {
    const text = `<div className="relative" data-node-id="1:2"></div>`
    const [node] = parseDesignContext(text, 'x.txt')
    expect(node.name).toBe('1:2')
  })
})
