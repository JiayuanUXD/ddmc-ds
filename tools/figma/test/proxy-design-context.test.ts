import { describe, expect, it } from 'vitest'
import { colorKey, colorValue } from '../src/color.js'
import { toTypography } from '../src/extract/text.js'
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

describe('parseDesignContext — Fix round 2：祖先字重/字族继承', () => {
  // 摘自 054-23635-8904-agent-aade49.txt:181-196（价格 frame，即 exception.typography-inherited-weight-price-28
  // 的成因）：字号/行高写在子节点 <p> 自己身上，字重+字族写在祖先 div 的 font-['DdmcSans:Bold']，子节点自己
  // 没有字重/字族类——此前只按节点自己的 class 记账，落到 toTypography 的缺省值 400/unknown；
  // 「单位」是祖先的兄弟节点（不是子节点），自己声明了 font-['PingFang_SC:Regular']，不应该被字重继承影响
  it('文字叶子没有自己的字重/字族类时，继承最近声明了字重/字族的祖先节点（价格 28/36 场景）', () => {
    const text = `
      <div className="[word-break:break-word] content-stretch flex font-['DdmcSans:Bold'] items-baseline not-italic relative shrink-0 text-[#ff3133] text-justify whitespace-nowrap" data-node-id="23635:8681" data-name="价格">
        <p className="leading-[18px] relative shrink-0 text-[16px]" data-node-id="23635:8682">
          ¥
        </p>
        <p className="leading-[36px] relative shrink-0 text-[28px]" data-node-id="23635:8683">
          38
        </p>
        <p className="leading-[18px] relative shrink-0 text-[16px]" data-node-id="23635:8684">
          .76
        </p>
      </div>
      <div className="content-stretch flex items-baseline pb-[5px] relative shrink-0" data-node-id="23635:8685" data-name="单位">
        <div className="[word-break:break-word] flex flex-col font-['PingFang_SC:Regular'] justify-end leading-[0] not-italic relative shrink-0 text-[#808080] text-[14px] whitespace-nowrap" data-node-id="23635:8686">
          <p className="leading-[16px]">/份</p>
        </div>
      </div>
    `
    const [price, unit] = parseDesignContext(text, '054.txt')
    // 整数部分：28px/36px，字重继承自祖先 font-['DdmcSans:Bold']（700），不是自身默认的 400
    const int = find(price.children ?? [], '23635:8683')
    expect(int?.type).toBe('TEXT')
    expect(int?.style).toMatchObject({ fontFamily: 'DdmcSans', fontWeight: 700, fontSize: 28, lineHeightPx: 36 })
    // ¥ 与小数部分：同一个祖先之下，也应该继承 700/DdmcSans
    const yuan = find(price.children ?? [], '23635:8682')
    const dec = find(price.children ?? [], '23635:8684')
    expect(yuan?.style).toMatchObject({ fontFamily: 'DdmcSans', fontWeight: 700, fontSize: 16, lineHeightPx: 18 })
    expect(dec?.style).toMatchObject({ fontFamily: 'DdmcSans', fontWeight: 700, fontSize: 16, lineHeightPx: 18 })
    // 「单位」是价格 frame 的兄弟节点，不在它底下，自己已经声明了 PingFang SC Regular（400），
    // 不应该被价格 frame 的字重继承影响
    const suffix = find(unit.children ?? [], '23635:8686')
    expect(suffix?.style).toMatchObject({ fontFamily: 'PingFang SC', fontWeight: 400 })
  })

  // 摘自 054-23635-8904-agent-aade49.txt:506-516（新版-商卡价格，即 exception.typography-inherited-weight-price-20
  // 的成因）：与上一个用例同一种写法，验证继承不受「¥」「.76」两个同级子节点干扰
  it('文字叶子没有自己的字重/字族类时，继承最近声明了字重/字族的祖先节点（商卡价格 20/20 场景）', () => {
    const text = `
      <div className="[word-break:break-word] content-stretch flex font-['DdmcSans:Bold'] items-baseline leading-[0] not-italic relative shrink-0 text-[#ff3133]" data-node-id="I23635:9008;6804:26562" data-name="价格">
        <div className="flex flex-col justify-center relative shrink-0 text-[14px] text-center w-[8px]" data-node-id="I23635:9008;6804:26563">
          <p className="leading-[16px]">¥</p>
        </div>
        <div className="flex flex-col justify-center relative shrink-0 text-[20px] text-justify whitespace-nowrap" data-node-id="I23635:9008;6804:26564">
          <p className="leading-[20px]">38</p>
        </div>
        <div className="flex flex-col justify-center relative shrink-0 text-[16px] text-justify whitespace-nowrap" data-node-id="I23635:9008;6804:26565">
          <p className="leading-[18px]">.76</p>
        </div>
      </div>
    `
    const [root] = parseDesignContext(text, '054.txt')
    const int = find(root.children ?? [], 'I23635:9008;6804:26564')
    expect(int?.type).toBe('TEXT')
    expect(int?.style).toMatchObject({ fontFamily: 'DdmcSans', fontWeight: 700, fontSize: 20, lineHeightPx: 20 })
  })

  // 合成用例：验证「继承不跨兄弟边界」与「自己声明优先于祖先继承」两条规则，真实语料里两者总是同时
  // 成立（找不到能单独拆开验证的真实摘录），做法与 ddds-source.ts 对应测试（Fix round 2：JSX 祖先字重
  // 继承）里的合成优先级用例一致
  it('子节点自己声明的字重优先于祖先继承；继承只沿父子链传递，不影响祖先的兄弟节点', () => {
    const text = `
      <div data-node-id="1:1">
        <div className="font-['DdmcFont:Bold']" data-node-id="1:2">
          <p className="text-[10px]" data-node-id="1:3">继承祖先</p>
          <p className="font-['DdmcFont:Medium'] text-[10px]" data-node-id="1:4">自己声明</p>
        </div>
        <p className="text-[10px]" data-node-id="1:5">祖先的兄弟，不继承</p>
      </div>
    `
    const [root] = parseDesignContext(text, 'x.txt')
    const inherited = find(root.children ?? [], '1:3')
    const own = find(root.children ?? [], '1:4')
    const uncle = find(root.children ?? [], '1:5')
    expect(inherited?.style).toMatchObject({ fontFamily: 'DdmcFont', fontWeight: 700 })
    expect(own?.style).toMatchObject({ fontFamily: 'DdmcFont', fontWeight: 500 }) // 自己的 Medium，不被祖先的 Bold 覆盖
    expect(uncle?.style?.fontWeight).toBeUndefined() // 不是「价格」的子节点，不应该继承到 700
  })
})

describe('parseDesignContext — final-fix-B1：完整文字上下文继承（字号/行高/字距/颜色）', () => {
  // 摘自 019-18716-9848-agent-a397ac.txt:73-89（品控溯源节点履历，即 final-fix-B.md 举例的 25708:142969–73）：
  // 父节点 25708:142968 自己声明了字族/字号/颜色，5 个子节点各自只有 flex 布局类、没有任何文字类，
  // 文字（"产地采收"等）通过没有 id 的内层 <p> 提供行高。此前 FontCtx 只继承字重/字族，子节点拿不到
  // 字号，toTypography 因为 fontSize undefined 直接返回 null，这些文字节点在普查里整体消失
  // （extract/text.ts:13）；同时 25708:142968 自己的 text-[#4d4d4d] 被当成 fill 记到容器上（:327-333）。
  it('字号、颜色随字重/字族一起从声明了文字样式的祖先继承到子节点', () => {
    const text = `
      <div className="[word-break:break-word] content-stretch flex font-['PingFang_SC:Regular'] items-center justify-between leading-[0] not-italic relative shrink-0 text-[#4d4d4d] text-[12px] w-full whitespace-nowrap" data-node-id="25708:142968">
        <div className="flex flex-col justify-center relative shrink-0" data-node-id="25708:142969">
          <p className="leading-[16px]">产地采收</p>
        </div>
        <div className="flex flex-col justify-center relative shrink-0" data-node-id="25708:142970">
          <p className="leading-[16px]">供应商发货</p>
        </div>
      </div>
    `
    const [root] = parseDesignContext(text, '019.txt')
    // 容器自己：仍是 FRAME（有真实子节点），不应该因为 text-[#4d4d4d] 产生自己的 fill
    expect(root.type).toBe('FRAME')
    expect(root.fills ?? []).toHaveLength(0)

    const first = find(root.children ?? [], '25708:142969')
    const second = find(root.children ?? [], '25708:142970')
    expect(first?.type).toBe('TEXT')
    expect(first?.style).toMatchObject({ fontFamily: 'PingFang SC', fontWeight: 400, fontSize: 12, lineHeightPx: 16 })
    expect(fillKey(first)).toBe('#4D4D4D')
    expect(second?.style).toMatchObject({ fontFamily: 'PingFang SC', fontWeight: 400, fontSize: 12, lineHeightPx: 16 })
    expect(fillKey(second)).toBe('#4D4D4D')
    // toTypography 不再因为缺字号返回 null
    expect(toTypography(first!.style!)).not.toBeNull()
  })

  it('文字上下文同样穿过没有 data-node-id 的透明祖先（合成用例，隔离验证透明层不阻断继承）', () => {
    const text = `
      <div className="text-[#333333] text-[14px] font-['PingFang_SC:Regular']" data-node-id="1:10">
        <div className="flex">
          <p data-node-id="1:11">继承透明祖先</p>
        </div>
      </div>
    `
    const [root] = parseDesignContext(text, 'x.txt')
    const leaf = find(root.children ?? [], '1:11')
    expect(leaf?.type).toBe('TEXT')
    expect(leaf?.style).toMatchObject({ fontFamily: 'PingFang SC', fontSize: 14 })
    expect(fillKey(leaf)).toBe('#333333')
  })
})

describe('parseDesignContext — final-fix-B1：混合样式文字（styleOverrideTable）', () => {
  // 摘自 045-25708-143256-agent-aade49.txt:18-21（图文详情「生产日期」行）：容器 <p> 用 text-[0px] 占位
  // （真正的字号/行高分别在两个没有 id 的 <span> 上），此前 span 被当成透明元素、只吸收 leading，
  // text-[0px] 又被无条件记成假的 0 号字（:575-581）。修复：0px 不记，多个 span 分别落到第一个 run
  // 合并进基础样式、其余进 styleOverrideTable（提取器已经会读 styleOverrideTable）。
  it('容器 text-[0px] 不产生假字号；两个 span run 分别成为基础样式与 styleOverrideTable 一条覆盖', () => {
    const text = `
      <p className="[word-break:break-word] font-['PingFang_SC:Regular'] leading-[0] not-italic relative shrink-0 text-[#1a1a1a] text-[0px] w-[249px]" data-node-id="I25708:143257;10788:29961">
        <span className="leading-[16px] text-[14px]">2022年12月01日</span>
        <span className="leading-[16px] text-[#808080] text-[12px]">（时间以实物为准）</span>
      </p>
    `
    const [node] = parseDesignContext(text, '045.txt')
    expect(node.type).toBe('TEXT')
    // 基础样式：容器的字族/颜色 + 第一个 span 的字号/行高（不是假的 0）
    expect(node.style).toMatchObject({ fontFamily: 'PingFang SC', fontWeight: 400, fontSize: 14, lineHeightPx: 16 })
    expect(fillKey(node)).toBe('#1A1A1A')
    expect(toTypography(node.style!)?.fontSize).toBe(14)

    // 第二个 span 作为 styleOverrideTable 的一条覆盖：自己的字号/颜色，与基础样式合并后是不同的文字样式
    const overrides = Object.values(node.styleOverrideTable ?? {})
    expect(overrides).toHaveLength(1)
    const merged = toTypography({ ...node.style, ...overrides[0] })
    expect(merged).toMatchObject({ fontSize: 12, lineHeight: 16 })
    expect(merged).not.toEqual(toTypography(node.style!))
    const overrideColor = overrides[0]!.fills?.[0]?.color
    expect(overrideColor && colorKey(colorValue(overrideColor, 1))).toBe('#808080')
  })

  // 摘自 095-18716-9531-agent-a292fd.txt:50-54（好评率，3 个 span，第 3 个还换了字族）
  it('三个 span run：第一个并入基础样式，其余两个各自成为 styleOverrideTable 条目', () => {
    const text = `
      <p className="[word-break:break-word] font-['PingFang_SC:Semibold'] leading-[0] not-italic relative shrink-0 text-[#00b740] text-[0px] whitespace-nowrap" data-node-id="25708:143104">
        <span className="leading-[18px] text-[12px]">近1个月好评</span>
        <span className="leading-[18px] text-[12px] tracking-[3px]">率</span>
        <span className="font-['DdmcSans:Medium'] leading-[18px] text-[13px]">99.9%</span>
      </p>
    `
    const [node] = parseDesignContext(text, '095.txt')
    expect(node.style).toMatchObject({ fontFamily: 'PingFang SC', fontWeight: 600, fontSize: 12, lineHeightPx: 18 })
    const overrides = Object.values(node.styleOverrideTable ?? {})
    expect(overrides).toHaveLength(2)
    expect(overrides.some((o) => o.letterSpacing === 3)).toBe(true)
    expect(overrides.some((o) => o.fontFamily === 'DdmcSans' && o.fontWeight === 500 && o.fontSize === 13)).toBe(true)
  })
})

describe('parseDesignContext — final-fix-B1：按边描边', () => {
  // 摘自 045-25708-143256-agent-aade49.txt:7（图文详情「标题」行）：border-b（不带方括号，Tailwind 默认 1px）
  // 此前完全不识别（:267-280），描边宽度、颜色都丢失
  it('裸 border-b 记为 1px 描边，颜色取自同节点的 border-[hex]', () => {
    const text = `<div className="border-[#e6e6e6] border-b border-dashed content-stretch flex flex-col items-start pb-[12px] relative shrink-0 w-[339px]" data-node-id="I25708:143257;10788:29936" data-name="标题"></div>`
    const [node] = parseDesignContext(text, '045.txt')
    expect(node.strokeWeight).toBe(1)
    expect(fillKey({ ...node, fills: node.strokes } as FigmaNode)).toBe('#E6E6E6')
  })

  // 摘自 054-23635-8904-agent-aade49.txt:478（促销信息）：三个方向各带 [0.5px]，颜色是 rgba 字面量
  it('border-b-[0.5px]/border-r-[0.5px]/border-t-[0.5px] 记为 0.5px 描边，颜色取自 border-[rgba(...)]', () => {
    const text = `<div className="border-[rgba(255,51,51,0.3)] border-b-[0.5px] border-r-[0.5px] border-solid border-t-[0.5px] content-stretch flex items-center justify-center px-[3px] py-px relative rounded-br-[3px] rounded-tr-[3px] shrink-0" data-node-id="I23635:9004;4079:55516;1161:21760" data-name="促销信息"></div>`
    const [node] = parseDesignContext(text, '054.txt')
    expect(node.strokeWeight).toBe(0.5)
    const strokeColor = node.strokes?.[0]?.color
    expect(strokeColor && colorKey(colorValue(strokeColor, node.strokes![0].opacity ?? 1))).toBe('#FF3333@0.3')
  })
})

describe('parseDesignContext — final-fix-B1：条件 id', () => {
  // 摘自 048-23635-8904-agent-aade49.txt:234（标题前标签右侧文字）：用 id={is2 ? "node-A" : "node-B"}
  // 代替 data-node-id，此前一律当透明元素（:553），className 是字面量、本该能提取的文字样式全部丢失
  it('id={cond ? "node-A" : "node-B"} 取第一个字面量分支的节点 id，className 正常解析', () => {
    const text = `
      <p className="[word-break:break-word] flex-[1_0_0] font-['PingFang_SC:Regular'] leading-[14px] min-w-px not-italic relative text-[#1a1a1a] text-[12px] whitespace-pre-wrap" id={is2 ? "node-23635_8982" : "node-23635_8978"}>
        请改为商品真实标题
      </p>
    `
    const [node] = parseDesignContext(text, '048.txt')
    expect(node.id).toBe('23635:8982')
    expect(node.type).toBe('TEXT')
    expect(node.style).toMatchObject({ fontFamily: 'PingFang SC', fontWeight: 400, fontSize: 12, lineHeightPx: 14 })
    expect(fillKey(node)).toBe('#1A1A1A')
  })

  // id 表达式里的字面量不是「node-数字_数字」形状时（与真实语料里 data-node-id 的格式不符），
  // 不强行拼出一个 id——宁可保持透明，也不要记错数据
  it('id 表达式的字面量不是 node-数字_数字 形状时，无法判定，保持透明', () => {
    const text = `<div className="relative" id={cond ? "foo" : "bar"}></div>`
    const [node] = parseDesignContext(text, 'x.txt')
    expect(node).toBeUndefined()
  })
})
