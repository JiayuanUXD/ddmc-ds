// 「复制为 Markdown」（方案 §5.2）：把组件说明拼成 Markdown，方便贴给 AI；以及与参数表共用的参数格式化。
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { loadBlockUsage, loadContractDetail, loadRulesMd } from '../src/data/component-loaders.js'
import { allContracts, isTemplateContract } from '../src/data/contracts.js'
import { buildComponentMarkdown, demoteHeadings, importLine, markdownInputFrom, stripStatusSection } from '../src/pages/components/component-markdown.js'
import type { ComponentMarkdownInput } from '../src/pages/components/component-markdown.js'
import { PROPS_TEXT_STRING_LIMIT, describeProps, describeType, isRequired } from '../src/pages/components/props-format.js'
import { renderRulesMarkdown } from '../src/pages/components/rules-markdown.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

describe('buildComponentMarkdown', () => {
  it('包含名称、状态、场景、引入代码、参数表、回调表与降级后的使用规则', () => {
    const md = buildComponentMarkdown({
      name: 'Button',
      label: '按钮',
      status: 'stable',
      summary: '页面主流程操作的通用按钮',
      layer: 'ui',
      props: {
        properties: {
          fullWidth: { type: 'boolean', label: '撑满宽度', description: '宽度撑满父容器', default: false },
          size: { enum: ['large', 'medium'], label: '尺寸' },
        },
      },
      callbacks: [{ name: 'onPress', label: '点击回调', description: '点击按钮时触发', payloadFields: [] }],
      events: [],
      rulesMd: '# 按钮使用规则\n\n## 何时使用\n\n主操作。',
    })
    expect(md).toContain('# 按钮（Button）')
    expect(md).toContain('状态：稳定')
    expect(md).toContain("import { Button } from '@ddmc-ds/ui'")
    expect(md).toContain('| fullWidth | boolean | false | 撑满宽度：宽度撑满父容器 |')
    expect(md).toContain('| size | large / medium | — | 尺寸 |')
    expect(md).toContain('| onPress | 点击回调 | — | 点击按钮时触发 |')
    expect(md).not.toContain('## 事件')
    expect(md).toContain('### 按钮使用规则')
    expect(md).toContain('#### 何时使用')
  })

  it('楼层没有引入代码，改为页面配置写法提示；没有参数时写明', () => {
    const md = buildComponentMarkdown({ name: 'ReviewArea', label: '评价区', status: 'draft', summary: '商详评价', layer: 'block', props: {}, callbacks: [], events: [] })
    expect(md).toContain('"type": "ReviewArea"')
    expect(md).toContain('没有参数。')
    expect(md).toContain('状态：草稿')
  })

  it('表格单元格里的竖线与换行被转义', () => {
    const md = buildComponentMarkdown({
      name: 'X',
      label: '甲',
      status: 'stable',
      summary: '',
      layer: 'ui',
      props: { properties: { a: { type: 'string', label: '说明|含竖线', description: '第一行\n第二行' } } },
      callbacks: [],
      events: [],
    })
    expect(md).toContain('说明\\|含竖线：第一行 第二行')
  })
})

describe('importLine / demoteHeadings', () => {
  it('ui 与 biz 给出各自的包名，楼层没有', () => {
    expect(importLine('Price', 'biz')).toBe("import { Price } from '@ddmc-ds/biz'")
    expect(importLine('ReviewArea', 'block')).toBeUndefined()
  })
  it('标题整体下降两级', () => {
    expect(demoteHeadings('# a\n## b\n正文 # 不是标题')).toBe('### a\n#### b\n正文 # 不是标题')
  })
})

// 以下是补的用例。
const base: Omit<ComponentMarkdownInput, 'layer'> = { name: 'X', label: '甲', status: 'stable', summary: '', props: {}, callbacks: [], events: [] }

// 联合类型（评审 I2）：JSON Schema 里 type 可以是数组（number | string），也可以没有 type 而是 anyOf/oneOf
describe('describeType', () => {
  it('type 是数组（联合类型）：用竖线连起来', () => {
    expect(describeType({ type: ['number', 'string'] })).toBe('number | string')
    expect(describeType({ type: 'string' })).toBe('string')
  })

  it('没有 type、有 anyOf / oneOf：连起各成员的类型；成员是固定值就写出值，重复的合并', () => {
    expect(describeType({ anyOf: [{ type: 'number', const: 12 }, { type: 'number', const: 16 }, { type: 'number', const: 24 }] })).toBe('12 | 16 | 24')
    expect(describeType({ anyOf: [{ type: 'string' }, { type: 'number' }, { type: 'string' }] })).toBe('string | number')
    expect(describeType({ oneOf: [{ type: 'boolean' }, { type: ['number', 'string'] }] })).toBe('boolean | number | string')
  })

  it('枚举照旧：最多列 8 个取值，超出写「等共 N 个取值」；什么都没有写「—」', () => {
    expect(describeType({ enum: ['a', 'b'] })).toBe('a / b')
    expect(describeType({ enum: 'abcdefghij'.split('') })).toBe('a / b / c / d / e / f / g / h 等共 10 个取值')
    expect(describeType({ label: '子节点' })).toBe('—')
  })

  // 最终评审 C1：「复制为 Markdown」是给 AI 用的，AI 要知道每个合法取值；参数表（页面上给人看）仍然缩写
  it('full：枚举写全，超过 8 个也逐个列出；联合类型里的枚举成员同样写全', () => {
    const values = 'abcdefghij'.split('')
    expect(describeType({ enum: values }, { full: true })).toBe(values.join(' / '))
    expect(describeType({ anyOf: [{ enum: values }, { type: 'number' }] }, { full: true })).toBe(`${values.join(' / ')} | number`)
    expect(describeType({ enum: values }), '不给 full 时照旧缩写').toBe('a / b / c / d / e / f / g / h 等共 10 个取值')
  })
})

describe('isRequired', () => {
  it('在 required 里、并且没有默认值才算必填', () => {
    const schema = { properties: { a: { type: 'string' }, b: { type: 'string', default: 'x' }, c: { type: 'string' } }, required: ['a', 'b'] }
    expect(isRequired(schema, 'a')).toBe(true)
    expect(isRequired(schema, 'b')).toBe(false)
    expect(isRequired(schema, 'c')).toBe(false)
    expect(isRequired({}, 'a')).toBe(false)
  })

  it('默认值是 false、0、空字符串这类「假值」也是默认值', () => {
    const schema = { properties: { flag: { type: 'boolean', default: false }, count: { type: 'number', default: 0 } }, required: ['flag', 'count'] }
    expect(isRequired(schema, 'flag')).toBe(false)
    expect(isRequired(schema, 'count')).toBe(false)
  })
})

describe('buildComponentMarkdown：枚举写全（最终评审 C1）', () => {
  it('枚举超过 8 个取值：Markdown 里逐个列出，不写「等共 N 个取值」', () => {
    const values = 'abcdefghij'.split('')
    const md = buildComponentMarkdown({ ...base, layer: 'ui', props: { properties: { radius: { enum: values, label: '圆角' } } } })
    expect(md).toContain(`| radius | ${values.join(' / ')} | — | 圆角 |`)
    expect(md).not.toContain('等共')
  })

  it(
    '真实契约：Squircle 的 radius（设计变量的全部圆角阶梯名）在 Markdown 里一个不漏',
    async () => {
      const nav = allContracts.find((c) => c.name === 'Squircle')!
      const contract = await loadContractDetail(nav.source, nav.name)
      const values = ((contract?.jsonSchema as { properties?: Record<string, { enum?: unknown[] }> } | undefined)?.properties?.radius?.enum ?? []).map(String)
      expect(values.length, '前提：radius 的取值多于参数表缩写的 8 个').toBeGreaterThan(8)
      const md = buildComponentMarkdown(markdownInputFrom(nav, { contract, rulesMd: undefined, usage: undefined }))
      const row = md.split('\n').find((line) => line.startsWith('| radius |'))!
      expect(row.split(' | ')[1]).toBe(values.join(' / '))
    },
    60_000,
  )
})

describe('buildComponentMarkdown：联合类型、必填、回调与事件', () => {
  it('联合类型的参数照常拼出一行四列（类型里的竖线被转义）', () => {
    const md = buildComponentMarkdown({
      ...base,
      layer: 'block',
      props: { properties: { cartBadge: { type: ['number', 'string'], label: '购物车角标' }, size: { anyOf: [{ const: 12 }, { const: 16 }], label: '尺寸' } } },
    })
    expect(md).toContain('| cartBadge | number \\| string | — | 购物车角标 |')
    expect(md).toContain('| size | 12 \\| 16 | — | 尺寸 |')
  })

  it('必填的参数在说明里标明「（必填）」，选填的不带', () => {
    const md = buildComponentMarkdown({
      ...base,
      layer: 'ui',
      props: { properties: { items: { type: 'array', label: 'Tab 列表' }, value: { type: 'string', label: '当前值', description: '受控' } }, required: ['items'] },
    })
    expect(md).toContain('| items | array | — | Tab 列表（必填） |')
    expect(md).toContain('| value | string | — | 当前值：受控 |')
  })

  // zod 的输出 schema 把带 .default() 的字段也列进 required（输出里一定有它），但调用方可以不传：有默认值就不算必填。
  // 真实契约里 163 个 required 项有 72 个带默认值（PrimaryTemplate 的 header、ProductCard 的 layout……）
  it('有默认值的参数不标「（必填）」：JSON Schema 的 required 里有它，但调用方可以不传', () => {
    const md = buildComponentMarkdown({
      ...base,
      layer: 'ui',
      props: {
        properties: { header: { type: 'string', label: '头部样式', default: 'standard' }, items: { type: 'array', label: 'Tab 列表' } },
        required: ['header', 'items'],
      },
    })
    expect(md).toContain('| header | string | "standard" | 头部样式 |')
    expect(md).toContain('| items | array | — | Tab 列表（必填） |')
  })

  it('没有回调、没有事件时，不出现「## 回调」「## 事件」；有的时候各自一张四列表', () => {
    const none = buildComponentMarkdown({ ...base, layer: 'ui' })
    expect(none).not.toContain('## 回调')
    expect(none).not.toContain('## 事件')
    const both = buildComponentMarkdown({
      ...base,
      layer: 'ui',
      callbacks: [{ name: 'onPress', label: '点击', payloadFields: [] }],
      events: [{ name: 'claim', label: '领取', description: 'couponId 为券 id', payloadFields: ['couponId'] }],
    })
    expect(both).toContain('## 回调\n\n| 名称 | 中文名 | 载荷字段 | 说明 |')
    expect(both).toContain('## 事件\n\n| 名称 | 中文名 | 载荷字段 | 说明 |')
    expect(both).toContain('| claim | 领取 | couponId | couponId 为券 id |')
  })
})

// 楼层与骨架的用法（评审 I3）：有真实用例就给真实的页面配置片段和出处（与页面「用法」一节同一份数据）；没有就按层给写法提示。
// 骨架（layer 仍是 block）写在页面配置的 template 字段里，不是插槽里的楼层 type。这个字段有两处：页面顶层（页面自己的骨架），
// 和浮层里的 overlays.<名>.template（浮层自己的骨架，如 sheet）；说明按用例实际所在的位置写（评审 N1），没有用例时两处都说
describe('buildComponentMarkdown：楼层与骨架的用法', () => {
  const blockSnippet = JSON.stringify({ id: 'reviewArea', type: 'ReviewArea', props: { $mock: 'product.review' } }, null, 2)
  const templateSnippet = JSON.stringify({ type: 'secondary', props: { title: '确认订单' } }, null, 2)
  const sheetSnippet = JSON.stringify({ type: 'sheet', props: { title: '优惠', height: 'max85' } }, null, 2)

  it('楼层有真实用例：给出页面配置里的那一段和出处', () => {
    const md = buildComponentMarkdown({
      ...base,
      name: 'ReviewArea',
      layer: 'block',
      usage: { file: 'content/pages/product-detail/page.json', snippet: blockSnippet, where: { kind: 'block' } },
    })
    expect(md).toContain('## 用法\n\n在页面配置的插槽（`slots`）里这样写')
    expect(md).toContain('```json\n' + blockSnippet + '\n```')
    expect(md).toContain('出处：`content/pages/product-detail/page.json`')
    expect(md).not.toContain('template')
  })

  it('骨架有真实用例（页面自己的骨架）：说明它写在页面配置顶层的 template 字段里，并给出那一段和出处', () => {
    const md = buildComponentMarkdown({
      ...base,
      name: 'SecondaryTemplate',
      layer: 'block',
      isTemplate: true,
      usage: { file: 'content/pages/checkout/page.json', snippet: templateSnippet, where: { kind: 'page-template' } },
    })
    expect(md).toContain('## 用法\n\n在页面配置顶层的 `template` 字段里这样写')
    expect(md).toContain('```json\n' + templateSnippet + '\n```')
    expect(md).toContain('出处：`content/pages/checkout/page.json`')
    expect(md).not.toContain('"type": "SecondaryTemplate"')
    expect(md).not.toContain('overlays')
  })

  it('骨架的真实用例在浮层里（SheetTemplate）：说明它写在页面配置的 overlays.<名>.template 里，不说成页面顶层的 template', () => {
    const md = buildComponentMarkdown({
      ...base,
      name: 'SheetTemplate',
      layer: 'block',
      isTemplate: true,
      usage: { file: 'content/pages/product-detail/page.json', snippet: sheetSnippet, where: { kind: 'overlay-template', overlay: 'coupons' } },
    })
    expect(md).toContain('## 用法\n\n在页面配置的 `overlays.coupons.template` 字段（浮层自己的骨架）里这样写：')
    expect(md).toContain('```json\n' + sheetSnippet + '\n```')
    expect(md).toContain('出处：`content/pages/product-detail/page.json`')
    expect(md).not.toContain('在页面配置顶层的 `template` 字段里这样写')
    expect(md).not.toContain('"type": "SheetTemplate"')
  })

  it('骨架没有页面在用：说明 template 字段有两处写法（页面顶层的 template、浮层的 overlays.<名>.template），不说成只有顶层一处', () => {
    const md = buildComponentMarkdown({ ...base, name: 'SecondaryTemplate', layer: 'block', isTemplate: true })
    expect(md).toContain('写在页面配置的 `template` 字段里（页面顶层的 `template`，或浮层的 `overlays.<名>.template`）')
    expect(md).not.toContain('写在页面配置顶层的')
  })

  it('骨架没有页面在用：不把骨架当楼层写成 "type": "<骨架名>"，也不编造注册名', () => {
    const md = buildComponentMarkdown({ ...base, name: 'SecondaryTemplate', layer: 'block', isTemplate: true })
    expect(md).toContain('<骨架的注册名>')
    expect(md).not.toContain('"type": "SecondaryTemplate"')
    expect(md).not.toContain('"secondary"')
  })

  it('楼层没有页面在用：仍是「"type": "<楼层名>"」的写法提示', () => {
    const md = buildComponentMarkdown({ ...base, name: 'ReviewArea', layer: 'block' })
    expect(md).toContain('在页面配置里写 `"type": "ReviewArea"`')
  })

  it('ui、biz 给引入代码，不受 usage 影响', () => {
    const md = buildComponentMarkdown({ ...base, name: 'Button', layer: 'ui', usage: { file: 'x', snippet: '{}', where: { kind: 'block' } } })
    expect(md).toContain("import { Button } from '@ddmc-ds/ui'")
    expect(md).not.toContain('出处')
  })
})

// 快照（方案 §10）：固定输入，把各节的顺序、空行都钉住
describe('buildComponentMarkdown：快照', () => {
  it('组件（ui）：名称、状态、场景、引入代码、参数、回调、事件、降级后的使用规则', () => {
    const md = buildComponentMarkdown({
      name: 'Button',
      label: '按钮',
      status: 'stable',
      summary: '页面主流程操作的通用按钮',
      layer: 'ui',
      props: {
        properties: {
          children: { label: '按钮文案', description: '按钮上的文字' },
          size: { enum: ['large', 'medium', 'small'], label: '尺寸', default: 'large', description: '对应 Large / Medium / Small' },
          fullWidth: { type: 'boolean', label: '撑满宽度', description: '宽度撑满父容器', default: false },
          cartBadge: { type: ['number', 'string'], label: '购物车角标' },
          note: { type: 'string', label: '备注', description: '第一行\n第二行含 | 竖线' },
          // 最终评审 C1：超过 8 个取值的枚举，Markdown 里也逐个列出（参数表里才缩写成「等共 N 个取值」）
          radius: { enum: ['0', '2', '4', '6', '8', '10', '12', '16', '20', 'full'], label: '圆角' },
        },
        // size 有默认值：在 required 里也不标必填（快照里它那一行没有「（必填）」）
        required: ['children', 'cartBadge', 'size'],
      },
      callbacks: [{ name: 'onPress', label: '点击回调', description: '点击按钮时触发', payloadFields: [] }],
      events: [{ name: 'claim', label: '领取', description: 'couponId 为该券的 id', payloadFields: ['couponId', 'source'] }],
      rulesMd: '# 按钮使用规则\n\n## 何时使用\n\n主操作。\n\n```bash\n# 不是标题\n```\n\n### 细分\n\n- 要点',
    })
    expect(md).toMatchInlineSnapshot(`
      "# 按钮（Button）

      状态：稳定

      页面主流程操作的通用按钮

      ## 用法

      \`\`\`tsx
      import { Button } from '@ddmc-ds/ui'
      \`\`\`

      ## 参数

      | 参数 | 类型 | 默认值 | 说明 |
      |---|---|---|---|
      | children | — | — | 按钮文案（必填）：按钮上的文字 |
      | size | large / medium / small | "large" | 尺寸：对应 Large / Medium / Small |
      | fullWidth | boolean | false | 撑满宽度：宽度撑满父容器 |
      | cartBadge | number \\| string | — | 购物车角标（必填） |
      | note | string | — | 备注：第一行 第二行含 \\| 竖线 |
      | radius | 0 / 2 / 4 / 6 / 8 / 10 / 12 / 16 / 20 / full | — | 圆角 |

      ## 回调

      | 名称 | 中文名 | 载荷字段 | 说明 |
      |---|---|---|---|
      | onPress | 点击回调 | — | 点击按钮时触发 |

      ## 事件

      | 名称 | 中文名 | 载荷字段 | 说明 |
      |---|---|---|---|
      | claim | 领取 | couponId、source | couponId 为该券的 id |

      ## 使用规则

      ### 按钮使用规则

      #### 何时使用

      主操作。

      \`\`\`bash
      # 不是标题
      \`\`\`

      ##### 细分

      - 要点
      "
    `)
  })

  it('骨架（有真实用例）：用法是页面配置里 template 字段的真实片段与出处', () => {
    const md = buildComponentMarkdown({
      name: 'SecondaryTemplate',
      label: '二级页',
      status: 'draft',
      summary: '二级及以下页面骨架',
      layer: 'block',
      isTemplate: true,
      usage: {
        file: 'content/pages/checkout/page.json',
        snippet: JSON.stringify({ type: 'secondary', props: { header: 'standard', title: '确认订单' } }, null, 2),
        where: { kind: 'page-template' },
      },
      props: { properties: { title: { type: 'string', label: '标题' } } },
      callbacks: [],
      events: [],
    })
    expect(md).toMatchInlineSnapshot(`
      "# 二级页（SecondaryTemplate）

      状态：草稿

      二级及以下页面骨架

      ## 用法

      在页面配置顶层的 \`template\` 字段里这样写：

      \`\`\`json
      {
        "type": "secondary",
        "props": {
          "header": "standard",
          "title": "确认订单"
        }
      }
      \`\`\`

      出处：\`content/pages/checkout/page.json\`

      ## 参数

      | 参数 | 类型 | 默认值 | 说明 |
      |---|---|---|---|
      | title | string | — | 标题 |
      "
    `)
  })
})

// 复制为 Markdown 是给 AI 看的：任何一个真实契约都不能拼不出来（评审 I2：PrimaryTemplate 的联合类型参数曾让它整个抛错）
describe('真实契约：每个组件、楼层、骨架都拼得出 Markdown', () => {
  const cellsOf = (row: string) => row.split(/(?<!\\)\|/).length - 2

  // 页面（与「复制为 Markdown」）拿到的契约是 loadContractDetail 按 source 加载的那一份。楼层、骨架的 <kebab>.contract.ts 导出的是
  // 定义（xxxDef，没有 jsonSchema），完整契约是 packages/blocks/src/contracts.ts 里再包一层才有的——没补上 jsonSchema，34 个楼层与骨架
  // 页的参数表就永远是「该组件没有参数」，复制出去的 Markdown 也是「没有参数。」
  it(
    '每个契约都有 jsonSchema，参数个数与契约的 props 一致（楼层、骨架也一样）',
    async () => {
      const wrong: string[] = []
      for (const nav of allContracts) {
        const contract = await loadContractDetail(nav.source, nav.name)
        const declared = Object.keys(contract?.props.shape ?? {})
        const described = Object.keys((contract?.jsonSchema as { properties?: object } | undefined)?.properties ?? {})
        if (!contract || described.join() !== declared.join()) wrong.push(`${nav.name}：契约声明 ${declared.length} 个参数，jsonSchema 里有 ${described.length} 个`)
      }
      expect(wrong).toEqual([])
    },
    60_000,
  )

  it(
    '逐个拼：不抛错，参数、回调、事件表的每一行都是四列',
    async () => {
      expect(allContracts.length, '前提：拿到全部契约').toBeGreaterThan(80)
      const failures: string[] = []
      for (const nav of allContracts) {
        try {
          const [contract, rulesMd, usage] = await Promise.all([
            loadContractDetail(nav.source, nav.name),
            loadRulesMd(nav.source),
            nav.layer === 'block' ? loadBlockUsage(nav.name) : undefined,
          ])
          if (!contract) throw new Error('没有加载到契约')
          const options = { isTemplate: isTemplateContract(nav.name) }
          const full = buildComponentMarkdown(markdownInputFrom(nav, { contract, rulesMd, usage }, options))
          if (!full.startsWith(`# ${nav.label}（${nav.name}）`)) throw new Error('标题不对')
          // 使用规则、真实用例里可能自带表格与代码：查生成的三种表，不带这两样
          const bare = buildComponentMarkdown(markdownInputFrom(nav, { contract, rulesMd: undefined, usage: undefined }, options))
          for (const row of bare.split('\n').filter((line) => line.startsWith('|'))) {
            if (cellsOf(row) !== 4) throw new Error(`表格行不是四列：${row}`)
          }
        } catch (error) {
          failures.push(`${nav.name}：${error instanceof Error ? error.message : String(error)}`)
        }
      }
      expect(failures).toEqual([])
    },
    60_000,
  )

  // 评审 N1：SheetTemplate 只在浮层里用到，说明曾对它也说「页面配置顶层的 template」，照着写会让整页变成浮层。
  // 这里不复述实现，而是拿页面配置当裁判：说明点名的位置（没写 overlays.<名>.template 就是页面顶层的 template）
  // 在出处 page.json 里取出来，必须就是复制出去的那一段。SheetTemplate 的第一处用例是分类页的「全部分类」浮层
  // （main 修复波 §4.5 加的；原来是商详页的优惠浮层 coupons）
  it('骨架都拿得到真实用例，说明点名的位置上就是复制出去的那一段（页面自己的骨架写顶层 template，SheetTemplate 写 overlays.allCategories.template）；楼层的写在插槽里', async () => {
    const templates = allContracts.filter((nav) => isTemplateContract(nav.name))
    expect(templates.length, '前提：有骨架').toBeGreaterThan(0)
    const copies = new Map<string, string>()
    for (const nav of templates) {
      const [contract, usage] = await Promise.all([loadContractDetail(nav.source, nav.name), loadBlockUsage(nav.name)])
      expect(usage, `${nav.name} 有页面在用`).toBeDefined()
      const md = buildComponentMarkdown(markdownInputFrom(nav, { contract, rulesMd: undefined, usage }, { isTemplate: true }))
      expect(md, nav.name).toContain(`出处：\`${usage!.file}\``)
      const claimedPlace = /## 用法\n\n(.*?)里这样写：/.exec(md)?.[1]
      expect(claimedPlace, `${nav.name} 的用法一节没有说写在哪里`).toBeDefined()
      const overlay = /`overlays\.([^`.]+)\.template`/.exec(claimedPlace!)?.[1]
      const page = JSON.parse(readFileSync(join(REPO_ROOT, usage!.file), 'utf8')) as { template?: unknown; overlays?: Record<string, { template?: unknown }> }
      const atClaimedPlace = overlay === undefined ? page.template : page.overlays?.[overlay]?.template
      expect(JSON.stringify(atClaimedPlace, null, 2), `${nav.name}：说明点名的「${claimedPlace}」在 ${usage!.file} 里放的不是复制出去的片段`).toBe(usage!.snippet)
      copies.set(nav.name, md)
    }
    expect(copies.get('PrimaryTemplate')).toContain('在页面配置顶层的 `template` 字段里这样写：')
    expect(copies.get('SecondaryTemplate')).toContain('在页面配置顶层的 `template` 字段里这样写：')
    expect(copies.get('SheetTemplate')).toContain('在页面配置的 `overlays.amountDetail.template` 字段（浮层自己的骨架）里这样写：')
    expect(copies.get('SheetTemplate')).not.toContain('在页面配置顶层的 `template` 字段里这样写')
    const reviewArea = allContracts.find((nav) => nav.name === 'ReviewArea')!
    const usage = await loadBlockUsage('ReviewArea')
    const md = buildComponentMarkdown(markdownInputFrom(reviewArea, { contract: undefined, rulesMd: undefined, usage }, { isTemplate: false }))
    expect(md).toContain('在页面配置的插槽（`slots`）里这样写')
  })
})

// 变体、状态表里的「参数」列：示例数据里有整段正文、data:image/svg+xml 图片地址，单条能有几 KB，原样展示会把表格撑爆。
describe('describeProps', () => {
  it('短的字符串、数字、布尔、键名原样保留，结构完整', () => {
    expect(describeProps({ variant: 'primary', size: 'large', fullWidth: true, count: 3, tags: [{ label: '新鲜' }] })).toBe(
      '{"variant":"primary","size":"large","fullWidth":true,"count":3,"tags":[{"label":"新鲜"}]}',
    )
  })

  it('过长的字符串（含嵌套在对象、数组里的）只留开头几个字加「…」，其余结构不变', () => {
    const long = 'data:image/svg+xml;utf8,' + '%3Csvg%20'.repeat(200)
    const text = describeProps({ avatar: long, reviews: [{ text: '好'.repeat(100), images: [long, long] }], ok: 1 })
    const parsed = JSON.parse(text) as { avatar: string; reviews: { text: string; images: string[] }[]; ok: number }
    expect(parsed.avatar).toBe(long.slice(0, PROPS_TEXT_STRING_LIMIT) + '…')
    expect(parsed.reviews[0]!.text).toBe('好'.repeat(PROPS_TEXT_STRING_LIMIT) + '…')
    expect(parsed.reviews[0]!.images).toEqual([parsed.avatar, parsed.avatar])
    expect(parsed.ok).toBe(1)
    expect(text.length, '缩短后比原文小得多').toBeLessThan(400)
  })

  it('刚好达到上限的字符串不缩短；按字符（不是 UTF-16 单元）数，不会把一个表情从中间截断', () => {
    const exact = 'a'.repeat(PROPS_TEXT_STRING_LIMIT)
    expect(describeProps({ v: exact })).toBe(`{"v":"${exact}"}`)
    const emoji = '😀'.repeat(PROPS_TEXT_STRING_LIMIT + 1)
    expect((JSON.parse(describeProps({ v: emoji })) as { v: string }).v).toBe('😀'.repeat(PROPS_TEXT_STRING_LIMIT) + '…')
  })
})

// 复制出去的 Markdown 里，使用规则整体下降两级（评审 M8）：一到六级都一样处理，最多到六级；围栏代码块里 # 开头的行是代码，不动
describe('demoteHeadings', () => {
  it('# ～ ###### 一律下降两级，最多到六级，层级关系不颠倒', () => {
    expect(demoteHeadings('# a\n## b\n### c\n#### d\n##### e\n###### f')).toBe('### a\n#### b\n##### c\n###### d\n###### e\n###### f')
  })

  it('围栏代码块（``` 与 ~~~ 都算）里 # 开头的行不动，围栏后面的标题照常下降', () => {
    expect(demoteHeadings('# a\n```bash\n# 注释\n## 也是注释\n```\n## b')).toBe('### a\n```bash\n# 注释\n## 也是注释\n```\n#### b')
    expect(demoteHeadings('~~~\n# x\n~~~\n# y')).toBe('~~~\n# x\n~~~\n### y')
  })

  it('围栏要用同样的符号、不少于开头的个数才算闭合：四个反引号围栏里的三个反引号行不算闭合', () => {
    expect(demoteHeadings('````\n```\n# x\n```\n````\n# y')).toBe('````\n```\n# x\n```\n````\n### y')
  })

  it('井号后面没有空格的不是标题；七个井号也不是', () => {
    expect(demoteHeadings('#标签\n#!/usr/bin/env node\n####### 七个')).toBe('#标签\n#!/usr/bin/env node\n####### 七个')
  })
})

// 复制出去的 Markdown 和 llms-full 里，使用规则不带「## 组件状态」一节：那是给人和审核看的过程记录，AI 用不上；页面上的使用规则不受影响
describe('stripStatusSection', () => {
  it('去掉「## 组件状态…」一节，到下一个二级标题为止，其余原样保留', () => {
    const md = ['# 标题', '', '出处一行', '', '## 组件状态：draft', '', '按 P3-R25 逐条列事实', '- (a) API：符合', '', '## 什么时候用', '', '放在页面顶部。', '', '## 常见误用', '', '- 不要这样'].join('\n')
    expect(stripStatusSection(md)).toBe(['# 标题', '', '出处一行', '', '## 什么时候用', '', '放在页面顶部。', '', '## 常见误用', '', '- 不要这样'].join('\n'))
  })

  it('这一节在最后、或没有这一节时也对', () => {
    expect(stripStatusSection('# a\n\n## 概述\n\n正文\n\n## 组件状态：draft\n\n过程记录').trim()).toBe('# a\n\n## 概述\n\n正文')
    expect(stripStatusSection('# a\n\n## 概述\n\n正文')).toBe('# a\n\n## 概述\n\n正文')
  })

  it('一级标题也结束这一节；三级标题（### 组件状态…）和别的二级标题不动', () => {
    expect(stripStatusSection('## 组件状态：draft\n\n记录\n\n# 另一篇\n\n正文')).toBe('# 另一篇\n\n正文')
    expect(stripStatusSection('## 概述\n\n### 组件状态说明\n\n正文\n\n## 组件规格\n\n表')).toBe('## 概述\n\n### 组件状态说明\n\n正文\n\n## 组件规格\n\n表')
  })

  it('围栏代码块里的 # 行是代码：不当标题，也不会提前结束这一节', () => {
    const inside = '## 组件状态：draft\n\n```bash\n## 什么时候用\n```\n\n仍在这一节里\n\n## 什么时候用\n\n留下'
    expect(stripStatusSection(inside)).toBe('## 什么时候用\n\n留下')
    const keep = '## 概述\n\n```bash\n## 组件状态：draft\n\n\n\n仍是代码\n```\n\n## 常见误用\n\n正文'
    expect(stripStatusSection(keep)).toBe(keep)
  })

  it('复制出去的 Markdown 里没有这一节，但状态仍在「状态：…」一行，其余规则都在', () => {
    const md = buildComponentMarkdown({
      name: 'Sample',
      label: '示例',
      status: 'draft',
      summary: '示例楼层',
      layer: 'block',
      props: {},
      callbacks: [],
      events: [],
      rulesMd: '# 示例使用规则\n\n## 组件状态：draft\n\n接手 T7 的过程记录\n\n## 什么时候用\n\n首屏需要主图时用。',
    })
    expect(md).toContain('状态：草稿')
    expect(md).toContain('首屏需要主图时用。')
    expect(md).not.toContain('组件状态')
    expect(md).not.toContain('接手 T7')
  })

  it('仓库里每份 rules.md 去掉这一节后，留下的内容里不再有它的标题，也没有多出来的空行', () => {
    const root = fileURLToPath(new URL('../../../', import.meta.url))
    let checked = 0
    for (const nav of allContracts) {
      let md: string
      try {
        md = readFileSync(join(root, nav.source, 'rules.md'), 'utf8')
      } catch {
        continue
      }
      checked += 1
      const stripped = stripStatusSection(md)
      expect(stripped, nav.name).not.toMatch(/^## 组件状态/m)
      // 去掉之前没有连续三个换行，去掉之后也不该有
      if (!/\n{3,}/.test(md)) expect(stripped, nav.name).not.toMatch(/\n{3,}/)
    }
    expect(checked, '至少要查到一批 rules.md').toBeGreaterThan(80)
  })
})

// 使用规则（rules.md）放在「使用规则」二级标题之下（P27）：开头的一级标题是文档标题、与「使用规则」重复，去掉；
// 二级降为三级、三级降为四级，更深的依次下降一级，最多到六级；每个标题带一个稳定的 id（rules-1、rules-2……）进本页目录
describe('renderRulesMarkdown', () => {
  const tags = (html: string) => [...html.matchAll(/<h(\d)[ >]/g)].map((m) => m[1])
  const ids = (html: string) => [...html.matchAll(/<h\d id="([^"]+)"/g)].map((m) => m[1])

  it('开头的一级标题去掉；二级降为三级，三级降为四级，更深的依次下降一级，最多到六级', () => {
    const html = renderRulesMarkdown('# 文档标题\n\n## b\n### c\n#### d\n##### e\n###### f')
    expect(tags(html)).toEqual(['3', '4', '5', '6', '6'])
    expect(html).not.toContain('文档标题')
  })

  it('开头有空行时，第一个非空的一级标题照样去掉', () => {
    const html = renderRulesMarkdown('\n\n# 文档标题\n\n## b')
    expect(tags(html)).toEqual(['3'])
    expect(html).not.toContain('文档标题')
  })

  it('不在开头的一级标题当二级处理（变成三级），「使用规则」里不会冒出二级标题', () => {
    const html = renderRulesMarkdown('## a\n\n# b\n\n## c')
    expect(tags(html)).toEqual(['3', '3', '3'])
    expect(html).toContain('>b</h3>')
  })

  it('每个标题一个稳定的 id：从 rules-1 起按出现顺序编号；每次调用都从 1 开始，连续渲染两次结果完全一样', () => {
    const md = '# 文档标题\n\n## 甲\n\n正文\n\n## 乙\n\n### 丙\n'
    const first = renderRulesMarkdown(md)
    expect(ids(first)).toEqual(['rules-1', 'rules-2', 'rules-3'])
    expect(renderRulesMarkdown(md)).toBe(first)
    expect(ids(renderRulesMarkdown('## 另一份文档'))).toEqual(['rules-1'])
  })

  it('标题里的行内代码、加粗照常渲染；正文不受影响', () => {
    const html = renderRulesMarkdown('## `size`（**尺寸**）\n\n正文')
    expect(html).toContain('<h3 id="rules-1"><code>size</code>（<strong>尺寸</strong>）</h3>')
    expect(html).toContain('<p>正文</p>')
  })

  it('只有文档标题的文件渲染成空', () => {
    expect(renderRulesMarkdown('# 只有标题').trim()).toBe('')
  })

  // 最终评审复查（裁决 P35）：表格外面套一层横向滚动容器（样式在 prose.css），表格比正文列还宽时在容器里滚动，不撑宽整页；
  // 指南里的表格由 scripts/docs-plugins.ts 的 rehype 插件套同一个类名。表格本身的输出照默认的来
  it('每张表格外面套着一层横向滚动容器，表格本身的输出不变；表格以外的内容不受影响', () => {
    const table = '| 甲 | `乙` |\n|---|:-:|\n| 1 | **2** |\n'
    const html = renderRulesMarkdown(`## 标题\n\n${table}\n段落\n\n${table}`)
    const wrapped = /<div class="docs-prose-table"><table>\n<thead>[\s\S]*?<\/table>\n<\/div>/g
    expect(html.match(wrapped)?.length, '两张表格各套一层容器').toBe(2)
    expect(html.match(/<table>/g)?.length).toBe(2)
    expect(html).toContain('<th align="center"><code>乙</code></th>')
    expect(html).toContain('<td align="center"><strong>2</strong></td>')
    expect(html).toContain('<p>段落</p>')
    expect(html).toContain('<h3 id="rules-1">标题</h3>')
  })
})
