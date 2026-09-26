import { describe, expect, it } from 'vitest'
import {
  deprecatedText,
  extractUtilityTokens,
  findArbitrary,
  findBare,
  findColor,
  findLength,
  findVarRefs,
  isWholeLength,
  MESSAGES,
  RULE_IDS,
  WARNING_RULES,
} from '../src/checks.js'

describe('findArbitrary', () => {
  it('识别任意值与任意属性（含变体、!important、负号）', () => {
    expect(findArbitrary('flex p-[13px] bg-brand')).toBe('p-[13px]')
    expect(findArbitrary('hover:bg-[#F7F7F7]')).toBe('hover:bg-[#F7F7F7]')
    expect(findArbitrary('[mask-type:alpha]')).toBe('[mask-type:alpha]')
    expect(findArbitrary('!-mt-[2px]')).toBe('!-mt-[2px]')
  })
  it('变体里的方括号不算；普通类名不算', () => {
    expect(findArbitrary('data-[state=open]:bg-page')).toBeNull()
    expect(findArbitrary('p-3 text-primary')).toBeNull()
  })
  it('Tailwind v4：结尾的 !important 也要去掉再判断', () => {
    expect(findArbitrary('p-[13px]!')).toBe('p-[13px]!')
    expect(findArbitrary('hover:p-[13px]!')).toBe('hover:p-[13px]!')
  })
  it('Tailwind v4：带任意值修饰符（/[…]）的类也算任意值', () => {
    expect(findArbitrary('bg-brand/[0.37]')).toBe('bg-brand/[0.37]')
    expect(findArbitrary('hover:bg-brand/[0.37]')).toBe('hover:bg-brand/[0.37]')
  })
})

describe('findBare', () => {
  it('识别 Tailwind 裸值工具类：去掉变体前缀、!important、开头负号之后匹配', () => {
    expect(findBare('opacity-37')).toBe('opacity-37')
    expect(findBare('z-12')).toBe('z-12')
    expect(findBare('hover:border-3')).toBe('hover:border-3')
    expect(findBare('-rotate-45')).toBe('-rotate-45')
    expect(findBare('leading-7')).toBe('leading-7')
    expect(findBare('duration-150')).toBe('duration-150')
  })
  it('反例：不带编号、不在前缀清单里、或值不是纯数字的命名工具类都不算', () => {
    expect(findBare('border')).toBeNull()
    expect(findBare('z-overlay')).toBeNull()
    expect(findBare('opacity-disabled')).toBeNull()
    expect(findBare('rounded-8')).toBeNull()
    expect(findBare('p-9')).toBeNull()
  })
  it('例外：border-0、outline-0、ring-0（无边框）豁免', () => {
    expect(findBare('border-0')).toBeNull()
    expect(findBare('outline-0')).toBeNull()
    expect(findBare('ring-0')).toBeNull()
  })
})

describe('findColor / findLength', () => {
  it('颜色：hex 与颜色函数', () => {
    expect(findColor("'#F7F7F7'")).toBe('#F7F7F7')
    expect(findColor('rgba(0, 0, 0, .5)')).toBe('rgba(')
    expect(findColor('#main')).toBeNull()
    expect(findColor('#12345')).toBeNull()
  })
  it('长度：跳过 0，百分比按配置', () => {
    expect(findLength('0px 12px', true)).toBe('12px')
    expect(findLength('calc(100% - var(--space-page-gutter))', true)).toBeNull()
    expect(findLength('50%', false)).toBe('50%')
    expect(findLength('translateY(-2px)', true)).toBe('-2px')
    expect(isWholeLength('375px')).toBe(true)
    expect(isWholeLength('宽 375px')).toBe(false)
  })
  it('变量引用：var() 与 Tailwind 的 (--x) 写法', () => {
    expect(findVarRefs('var(--color-green-500) bg-(--color-green-100)')).toEqual(['--color-green-500', '--color-green-100'])
  })
})

// ── TL_DEPRECATED / TL_VALUES（阶段 2 任务 4 需求 2、3）─────────────────────────────────────
describe('新增规则 ID：TL_DEPRECATED（警告）、TL_VALUES（错误）', () => {
  it('RULE_IDS / MESSAGES 都包含这两条规则，消息是中文', () => {
    expect(RULE_IDS).toContain('TL_DEPRECATED')
    expect(RULE_IDS).toContain('TL_VALUES')
    expect(MESSAGES.TL_DEPRECATED).toMatch(/[一-龥]/)
    expect(MESSAGES.TL_VALUES).toMatch(/[一-龥]/)
  })

  it('WARNING_RULES 只包含 TL_DEPRECATED：它不影响退出码，其余规则都是错误', () => {
    expect(WARNING_RULES.has('TL_DEPRECATED')).toBe(true)
    expect(WARNING_RULES.has('TL_VALUES')).toBe(false)
    expect(WARNING_RULES.has('TL_COLOR')).toBe(false)
  })
})

describe('extractUtilityTokens：从一段文本里提取"看起来像工具类"的空白分隔 token（去变体/!important/负号）', () => {
  it('按空白拆分，每个 token 附带去掉变体前缀、!、开头负号之后的 utility 名', () => {
    expect(extractUtilityTokens('rounded-old p-9')).toEqual([
      { token: 'rounded-old', utility: 'rounded-old' },
      { token: 'p-9', utility: 'p-9' },
    ])
  })
  it('变体前缀、!important、开头负号都在 utility 字段里被去掉，但 token 字段保留原样', () => {
    expect(extractUtilityTokens('hover:rounded-old')).toEqual([{ token: 'hover:rounded-old', utility: 'rounded-old' }])
    expect(extractUtilityTokens('rounded-old!')).toEqual([{ token: 'rounded-old!', utility: 'rounded-old' }])
    expect(extractUtilityTokens('-rounded-old')).toEqual([{ token: '-rounded-old', utility: 'rounded-old' }])
  })
})

describe('deprecatedText：格式化"已弃用，请改用 X"的提示文案', () => {
  it('拼出中文提示，包含原文本与替代项', () => {
    expect(deprecatedText('rounded-old', 'radius.new')).toBe('rounded-old（已弃用，请改用 radius.new）')
  })
})
