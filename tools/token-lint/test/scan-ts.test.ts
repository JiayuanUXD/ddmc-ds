import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { LintConfig } from '../src/config.js'
import type { KnownClasses } from '../src/known-classes.js'
import { scanTs } from '../src/scan-ts.js'

const cfg: LintConfig = JSON.parse(readFileSync(new URL('../exemptions.json', import.meta.url), 'utf8'))
const scan = (code: string, primitives: Set<string> | null = null) =>
  scanTs('x.tsx', code, cfg, primitives).map((v) => `${v.rule}:${v.text}`)

/** TL_UNKNOWN 专用：假的 KnownClasses，不走真实 Tailwind 编译，只按给定的已知类名列表判断——
 * 这批测试要验证的是 scanTs 找类名表达式的 AST 逻辑（哪些字符串该查、模板字面量的插值边界怎么切），
 * 不是 Tailwind 本身认不认识某个类（那部分由 known-classes.test.ts 用真实仓库单独验证）。 */
function fakeKnown(known: string[]): KnownClasses {
  return { isKnown: (token) => known.includes(token) }
}
const scanU = (code: string, known: string[]) =>
  scanTs('x.tsx', code, cfg, null, null, null, fakeKnown(known))
    .filter((v) => v.rule === 'TL_UNKNOWN')
    .map((v) => v.text)

describe('scanTs', () => {
  it('className 里的 Tailwind 任意值', () => {
    expect(scan('const a = <div className="p-[13px] bg-brand" />')).toEqual(['TL_ARBITRARY:p-[13px]'])
    expect(scan('const a = <div className={`p-[2px] ${x}`} />')).toEqual(['TL_ARBITRARY:p-[2px]'])
  })

  it('className 里的 Tailwind 裸值工具类；主题命名类与豁免值放行', () => {
    expect(scan('const a = <div className="opacity-37 flex" />')).toEqual(['TL_BARE:opacity-37'])
    expect(scan('const a = <div className="hover:border-3" />')).toEqual(['TL_BARE:hover:border-3'])
    expect(scan('const a = <div className={`-rotate-45 ${x}`} />')).toEqual(['TL_BARE:-rotate-45'])
    expect(scan('const a = <div className="border-0 z-overlay opacity-disabled" />')).toEqual([])
  })

  it('style 里写死的数字与长度；无单位属性、百分比、0 放行', () => {
    expect(scan("const a = <div style={{ padding: 12, flex: 1, width: '100%', top: '-26.08%', margin: 0 }} />")).toEqual(['TL_LENGTH:12'])
    expect(scan('const a = <div style={{ marginTop: -4 }} />')).toEqual(['TL_LENGTH:-4'])
    expect(scan("const a = <div style={{ border: '1px solid var(--color-border-default)' }} />")).toEqual(['TL_LENGTH:1px'])
  })

  it('条件、运算里的样式数字：三元、空值合并、加法、括号里的负号', () => {
    expect(scan('const a = <div style={{ height: lg ? 48 : 36 }} />')).toEqual(['TL_LENGTH:48', 'TL_LENGTH:36'])
    expect(scan('const a = <div style={{ width: w ?? 24 }} />')).toEqual(['TL_LENGTH:24'])
    expect(scan('const a = <div style={{ width: base + 4 }} />')).toEqual(['TL_LENGTH:4'])
    expect(scan('const a = <div style={{ marginTop: -(8) }} />')).toEqual(['TL_LENGTH:8'])
  })

  it('数组下标与函数调用参数里的数字不算样式写死值', () => {
    expect(scan('const a = <div style={{ width: arr[0] }} />')).toEqual([])
    expect(scan('const a = <div style={{ width: Math.max(1, x) }} />')).toEqual([])
  })

  it('无单位属性即使写在运算里也放行', () => {
    expect(scan('const a = <div style={{ flex: on ? 1 : 2 }} />')).toEqual([])
  })

  it('WebkitLineClamp、lineClamp 是无单位属性，裸数字放行', () => {
    expect(scan('const a = <div style={{ WebkitLineClamp: 3, lineClamp: 2 }} />')).toEqual([])
  })

  it('颜色：字面量一律拦截；颜色属性不用变量也拦截', () => {
    expect(scan("const c = '#F7F7F7'")).toEqual(['TL_COLOR:#F7F7F7'])
    expect(scan("const a = <div style={{ color: 'red' }} />")).toEqual(['TL_COLOR:red'])
    expect(scan("const a = <div style={{ color: 'var(--color-text-primary)', background: 'transparent' }} />")).toEqual([])
  })

  it('注释、导入路径、普通文案里的数值不算；整串长度字面量算', () => {
    expect(scan("// Figma 里是 #F7F7F7\nimport './a.css'\nconst label = '宽 375px 的屏'")).toEqual([])
    expect(scan("const w = '375px'")).toEqual(['TL_LENGTH:375px'])
  })

  it('CSSProperties 类型的对象按样式检查', () => {
    expect(scan("import type { CSSProperties } from 'react'\nconst s: CSSProperties = { gap: 8 }")).toEqual(['TL_LENGTH:8'])
  })

  it('变量名形如 styles/Styles 的对象字面量按样式检查，包括嵌套对象', () => {
    expect(scan('const styles = { card: { padding: 12 } }')).toEqual(['TL_LENGTH:12'])
    expect(scan('const cardStyles = { padding: 12 }')).toEqual(['TL_LENGTH:12'])
    expect(scan('const buttonStyle = { gap: 8 }')).toEqual(['TL_LENGTH:8'])
    expect(scan('const notAStyleThing = { padding: 12 }')).toEqual([])
  })

  it('声明返回类型为 CSSProperties 的函数，其返回的对象字面量按样式检查', () => {
    expect(scan('function getStyle(): CSSProperties { return { padding: 8 } }')).toEqual(['TL_LENGTH:8'])
    expect(scan('const getStyle = (): CSSProperties => ({ padding: 8 })')).toEqual(['TL_LENGTH:8'])
  })

  it('声明返回类型为 CSSProperties 的箭头函数，块语句体（{ return {...} }，而不是表达式体）里的写死值同样按样式检查（final-fix E4）', () => {
    // 用裸数字（而非带单位的字符串）才能真正验证「块语句体箭头函数」这条上下文传播路径：
    // 带单位的整串长度字符串（如 '12px'）不管在不在样式上下文里都会被 isWholeLength 拦下
    // （见 checkString 里 `inStyle || isWholeLength(trimmed)`），换成数字字面量后只有
    // checkStyleNumber 在 inStyle 为 true 时才会报，能真正区分"箭头函数块语句体的 return
    // 有没有被正确识别为样式上下文"这件事本身。
    expect(scan('const getStyle = (): CSSProperties => { return { padding: 8 } }')).toEqual(['TL_LENGTH:8'])
    // 同时保留任务书给出的原始例子（带单位字符串），确认它也确实被拦下——只是不能单独作为
    // 本条回归的判别依据。
    expect(scan("const s = (): CSSProperties => { return { width: '12px' } }")).toEqual(['TL_LENGTH:12px'])
  })

  it('声明返回 CSSProperties 的函数：只有被 return 的表达式才算样式上下文，函数体里其余局部变量不算', () => {
    expect(scan('function getStyle(): CSSProperties { const meta = { retries: 1, weight: 3 }; return { padding: 12 } }')).toEqual([
      'TL_LENGTH:12',
    ])
  })

  it('引用原始值：var() 与 Tailwind (--x) 写法', () => {
    const primitives = new Set(['--color-green-500'])
    const code = 'const a = <div style={{ color: \'var(--color-green-500)\' }} className="bg-(--color-green-500)" />'
    expect(scan(code, primitives)).toEqual(['TL_PRIMITIVE:--color-green-500', 'TL_PRIMITIVE:--color-green-500'])
  })

  it('报告行号与列号', () => {
    const [v] = scanTs('x.tsx', "const a = 1\nconst c = '#FFF'", cfg, null)
    expect([v.line, v.column]).toEqual([2, 11])
  })
})

// ── TL_UNKNOWN（阶段 3 任务 3）─────────────────────────────────────────────────────
describe('TL_UNKNOWN：未知工具类检查', () => {
  it('className 字面量里的未知类报错；已知类放行', () => {
    expect(scanU('const a = <div className="rounded-7 flex" />', ['flex'])).toEqual(['rounded-7'])
    expect(scanU('const a = <div className="flex rounded-card" />', ['flex', 'rounded-card'])).toEqual([])
  })

  it('已知的项目自有 CSS 类（非 Tailwind 形态）同样放行——按原样匹配已知类名列表，不要求形似工具类', () => {
    expect(scanU('const a = <div className="ddmc-sheet flex" />', ['ddmc-sheet', 'flex'])).toEqual([])
  })

  it('沒有传 knownClasses（null）时完全不报 TL_UNKNOWN——调用方决定要不要开启这项检查', () => {
    const out = scanTs('x.tsx', 'const a = <div className="totally-bogus-xyz" />', cfg, null, null, null, null)
    expect(out.filter((v) => v.rule === 'TL_UNKNOWN')).toEqual([])
  })

  it('变体前缀、!important、透明度修饰符：整段原样交给 isKnown 判断，不自己剥离', () => {
    // 已知列表里放的是"完整候选"，命中即放行——证明 hover:/!/ 开头结尾、/ 修饰符都没被剥掉再比较
    expect(scanU('const a = <div className="hover:rounded-card" />', ['hover:rounded-card'])).toEqual([])
    expect(scanU('const a = <div className="rounded-card!" />', ['rounded-card!'])).toEqual([])
    expect(scanU('const a = <div className="!rounded-card" />', ['!rounded-card'])).toEqual([])
    expect(scanU('const a = <div className="bg-brand/50" />', ['bg-brand/50'])).toEqual([])
    // 已知列表只有不带变体的基础形式时，带变体的完整候选找不到匹配，原样（未剥离）报出来
    expect(scanU('const a = <div className="hover:rounded-card" />', ['rounded-card'])).toEqual(['hover:rounded-card'])
  })

  it('模板字面量里紧贴插值的残片 token 跳过；被空白/字符串边界完整包住的 token 照常检查', () => {
    // text-${size}：唯一的 token "text-" 紧贴插值，整体跳过，不误报
    expect(scanU('const a = <div className={`text-${size}`} />', [])).toEqual([])
    // 头部以空白结尾：最后一个可见 token 与插值之间隔着空白，是完整 token，照常检查
    expect(scanU('const a = <div className={`flex unknown-one ${x}`} />', ['flex'])).toEqual(['unknown-one'])
    // 中间的 TemplateMiddle 两侧都紧贴插值，整体跳过；只有 tail 部分（结尾是真实字符串边界）里
    // 被空白包住的 token 会被检查
    expect(scanU('const a = <div className={`${a}mid${b} tail-bad`} />', [])).toEqual(['tail-bad'])
  })

  it('三元表达式两个分支都检查', () => {
    expect(scanU('const a = <div className={cond ? "flex" : "bogus-one"} />', ['flex'])).toEqual(['bogus-one'])
  })

  it('逻辑与/空值合并：只检查右侧（真正会拼进 className 的那部分）', () => {
    expect(scanU('const a = <div className={cond && "bogus-one"} />', [])).toEqual(['bogus-one'])
    expect(scanU('const a = <div className={maybeCond ?? "bogus-two"} />', [])).toEqual(['bogus-two'])
  })

  it('数组 + filter(Boolean) + join(\' \")：数组字面量的每个字符串元素都检查', () => {
    const code = "const a = <div className={['flex', isWide && 'bogus-one', className].filter(Boolean).join(' ')} />"
    expect(scanU(code, ['flex'])).toEqual(['bogus-one'])
  })

  it('clsx/classNames/cn 调用：每个字符串参数都检查', () => {
    expect(scanU('const a = <div className={clsx("flex", cond && "bogus-one")} />', ['flex'])).toEqual(['bogus-one'])
    expect(scanU('const a = <div className={classNames("adm-toast-main", "bogus-two")} />', ['adm-toast-main'])).toEqual(['bogus-two'])
  })

  it('变量名以 ClassName/Class 结尾：该变量的初始化表达式按类名表达式检查，即便使用处只是引用这个变量', () => {
    const code = "const wrapClassName = ['flex', 'bogus-one'].filter(Boolean).join(' ')\nconst a = <span className={wrapClassName} />"
    expect(scanU(code, ['flex'])).toEqual(['bogus-one'])
  })

  it('复数形式 Classes/ClassNames 结尾的变量与属性键同样检查（如 sizeClasses、itemClassNames）', () => {
    const code = "const sizeClasses = { large: 'bogus-one', small: 'flex' }\nconst x = { itemClassNames: ['bogus-two'] }"
    expect(scanU(code, ['flex'])).toEqual(['bogus-one', 'bogus-two'])
  })

  it('对象属性键以 Class/ClassName 结尾：该属性的值按类名表达式检查（如 SizeSpec.textClass）', () => {
    const code = "const SIZE_SPEC = { large: { textClass: 'bogus-one', paddingXKey: '12' } }"
    expect(scanU(code, [])).toEqual(['bogus-one'])
  })

  it('函数声明名以 ClassName 结尾且返回类名（react-router NavLink 的 className 可以是函数）：return 语句的表达式按类名表达式检查', () => {
    const code = "function linkClassName({ isActive }) { return isActive ? 'flex' : 'bogus-one' }"
    expect(scanU(code, ['flex'])).toEqual(['bogus-one'])
  })

  it('普通文案、非 className 相关的字符串字面量不受影响，即使内容不像已知类名', () => {
    expect(scanU("const label = '宽 375px 的屏'", [])).toEqual([])
    expect(scanU('const a = <Icon name="Right 2" />', [])).toEqual([])
    expect(scanU('const a = <div aria-label="购物车" />', [])).toEqual([])
  })

  it('className 只是单纯引用一个标识符（如 className={className}）：没有字面量可查，不报错也不崩溃', () => {
    expect(scanU('const a = <div className={className} />', [])).toEqual([])
  })

  it('避免重复报告：变量名匹配的初始化对象内部，属性键本身也匹配时不会被计两次', () => {
    // wrapClassName 这个变量名触发一次"按类名表达式检查"（对象字面量会递归进每个属性的值）；
    // activeClass 这个属性键自己也命中同一条规则——两条路径最终指向同一个字符串字面量、
    // 同一个源码位置，应当只报一次，不是两次。
    const code = "const wrapClassName = { activeClass: 'bogus-one', inactiveClass: 'flex' }"
    expect(scanU(code, ['flex'])).toEqual(['bogus-one'])
  })

  it('报告位置：模板字面量里的 token 定位到它在源码中的真实偏移（跳过残片后第一个真实 token 的列号）', () => {
    const code = 'const a = <div className={`flex bogus-one ${x}`} />'
    const [v] = scanTs('x.tsx', code, cfg, null, null, null, fakeKnown(['flex'])).filter((v) => v.rule === 'TL_UNKNOWN')
    expect(v.text).toBe('bogus-one')
    expect(code.slice(v.column - 1, v.column - 1 + v.text.length)).toBe('bogus-one')
  })
})
