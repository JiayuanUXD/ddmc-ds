// ─── Figma REST 接口节点的子集（只声明普查用到的字段，其余字段原样留在缓存里）───

export interface FigmaColor { r: number; g: number; b: number; a: number }
export interface VariableAlias { type: 'VARIABLE_ALIAS'; id: string }

export interface FigmaPaint {
  /** SOLID / GRADIENT_LINEAR / GRADIENT_RADIAL / GRADIENT_ANGULAR / GRADIENT_DIAMOND / IMAGE / VIDEO / EMOJI */
  type: string
  visible?: boolean
  opacity?: number
  color?: FigmaColor
  gradientStops?: { position: number; color: FigmaColor }[]
  /** 渐变把手（归一化坐标）：[0] 起点、[1] 终点，线性渐变据此算出方向 */
  gradientHandlePositions?: { x: number; y: number }[]
  boundVariables?: { color?: VariableAlias }
}

export interface FigmaEffect {
  /** DROP_SHADOW / INNER_SHADOW / LAYER_BLUR / BACKGROUND_BLUR */
  type: string
  visible?: boolean
  radius?: number
  spread?: number
  offset?: { x: number; y: number }
  color?: FigmaColor
  boundVariables?: Record<string, unknown>
}

export interface FigmaTypeStyle {
  fontFamily?: string
  fontWeight?: number
  fontSize?: number
  letterSpacing?: number
  lineHeightPx?: number
  lineHeightPercentFontSize?: number
  /** PIXELS / FONT_SIZE_% / INTRINSIC_% */
  lineHeightUnit?: string
  fills?: FigmaPaint[]
}

export interface FigmaNode {
  id: string
  name: string
  type: string
  visible?: boolean
  children?: FigmaNode[]
  fills?: FigmaPaint[]
  strokes?: FigmaPaint[]
  strokeWeight?: number
  effects?: FigmaEffect[]
  opacity?: number
  cornerRadius?: number
  rectangleCornerRadii?: number[]
  cornerSmoothing?: number
  absoluteBoundingBox?: { x: number; y: number; width: number; height: number } | null
  /** NONE / HORIZONTAL / VERTICAL / GRID */
  layoutMode?: string
  layoutWrap?: string
  primaryAxisAlignItems?: string
  paddingLeft?: number
  paddingRight?: number
  paddingTop?: number
  paddingBottom?: number
  itemSpacing?: number
  counterAxisSpacing?: number
  style?: FigmaTypeStyle
  styleOverrideTable?: Record<string, FigmaTypeStyle>
  componentId?: string
  /** 样式引用：键为 fill / stroke / text / effect（个别文件为复数形式） */
  styles?: Record<string, string>
  boundVariables?: Record<string, unknown>
}

export interface ComponentMeta { key: string; name: string; componentSetId?: string; remote?: boolean }
export interface ComponentSetMeta { key: string; name: string; remote?: boolean }

// ─── 普查数据 ───

/** 'proxy'：代理普查（离线来源，如设计上下文、旧仓库源码），不区分组件库/页面 */
export type SourceRole = 'library' | 'pages' | 'proxy'

/** 一个 Figma 页面抓取后的节点树 */
export interface SourceTree {
  fileKey: string
  fileName: string
  role: SourceRole
  pageId: string
  pageName: string
  /** 页面下的顶层节点 */
  roots: FigmaNode[]
  /** 节点 id → 组件信息（来自接口返回的 components） */
  components: Record<string, ComponentMeta>
  componentSets: Record<string, ComponentSetMeta>
}

export interface WalkContext {
  tree: SourceTree
  /** 所在的屏：页面下第一层不是 SECTION 的节点 */
  frame: FigmaNode | null
  /** 本节点或祖先是组件实例 */
  inInstance: boolean
  /** 祖先链（含本节点）中组件实例的层数 */
  instanceDepth: number
  /** 本节点或祖先是组件定义（COMPONENT / COMPONENT_SET） */
  inComponent: boolean
  /** 相对页面的深度，顶层节点为 0 */
  depth: number
}

export type Category =
  | 'color' | 'gradient' | 'typography' | 'spacing' | 'radius' | 'smoothing' | 'size' | 'shadow' | 'blur' | 'opacity'

/** 候选阶梯的分组：尺寸按属性拆成宽、高、描边宽度三组，其余与类别相同 */
export type ScaleGroup = Exclude<Category, 'size'> | 'size.width' | 'size.height' | 'size.strokeWeight'

export const SCALE_GROUPS: ScaleGroup[] = [
  'color', 'gradient', 'typography', 'spacing', 'radius', 'smoothing',
  'size.width', 'size.height', 'size.strokeWeight', 'shadow', 'blur', 'opacity',
]

export type BoundKind = 'variable' | 'style' | null

export interface SourceRef {
  fileKey: string
  pageName: string
  frameId: string | null
  frameName: string | null
  nodeId: string
  nodeName: string
}

export interface ColorValue { hex: string; alpha: number }
export interface GradientValue {
  type: string
  stops: { position: number; color: ColorValue }[]
  /** 仅线性渐变有意义：CSS 角度约定（0deg = 向上，90deg = 向右），整数，0–359 */
  angle?: number
}
export interface TypographyValue {
  fontFamily: string
  fontWeight: number
  fontSize: number
  lineHeight: number | 'auto'
  letterSpacing: number
}
export interface ShadowValue {
  type: 'DROP_SHADOW' | 'INNER_SHADOW'
  x: number
  y: number
  blur: number
  spread: number
  color: ColorValue
}
export type OccurrenceValue = ColorValue | GradientValue | TypographyValue | ShadowValue | number

/** 一次取值出现 */
export interface Occurrence {
  category: Category
  /** 细分属性：fill / stroke / text / paddingLeft / itemSpacing / cornerRadius / width / effect / layerBlur … */
  prop: string
  /** 归一化后的取值键：同键即同值 */
  key: string
  value: OccurrenceValue
  bound: BoundKind
  inInstance: boolean
  source: SourceRef
}

/** 按「分组 + 取值键」汇总后的统计 */
export interface ValueStat {
  group: ScaleGroup
  key: string
  value: OccurrenceValue
  count: number
  inInstance: number
  boundVariable: number
  boundStyle: number
  props: Record<string, number>
  samples: SourceRef[]
}

/**
 * final-fix-D（D5，C3 遗留）：普查扫描阶段本身就无法解析、因此从未进入 Occurrence/ValueStat 的取值
 * （目前只有渐变：省略角度、或写法本身无法识别——ddds-source.ts 的 scanGradients）。这些取值虽然
 * 拿不到具体取值内容，但「确实存在过一次取值、只是没能识别」本身是要计入覆盖率分母的事实（C3 曾把
 * 这个局限写进 coverage.md 的「计数口径」小节，但没有真正计入分母；本接口把它结构化下来，供
 * coverage.ts 的 buildCoverageReport 计入对应类别的 occurrences，并按未覆盖列进 values）。
 * 与 ValueStat 同样按「分组 + 原因」汇总，count 是这个原因出现的次数，samples 是代表性出处
 * （同 ValueStat，最多 5 条）。
 */
export interface SkippedStat {
  group: ScaleGroup
  /** 跳过原因，中文，如「渐变写法无法解析」「渐变省略了角度」 */
  reason: string
  count: number
  samples: SourceRef[]
}

export interface Distribution<T> {
  steps: { value: T; count: number }[]
  lowFrequency: { value: T; count: number }[]
}

export interface ColorCluster {
  id: string
  representative: ColorValue
  members: { key: string; count: number; deltaE: number }[]
  count: number
  boundRatio: number
}

export interface NumericScale extends Distribution<number> {
  group: ScaleGroup
  /** 以 2 / 3 / 4 为基数时，正数取值中是其倍数的占比（按出现次数） */
  baseUnits: { base: number; share: number }[]
  total: number
}

export interface TypographyCandidates {
  styles: { id: string; value: TypographyValue; count: number }[]
  lowFrequencyStyles: { value: TypographyValue; count: number }[]
  fontSizes: Distribution<number>
  fontWeights: Distribution<number>
  lineHeights: Distribution<number | 'auto'>
  fontFamilies: Distribution<string>
}

export interface ExactCandidates<T> {
  items: { id: string; key: string; value: T; count: number }[]
  lowFrequency: { key: string; value: T; count: number }[]
}

export interface Candidates {
  colors: { clusters: ColorCluster[]; lowFrequency: ColorCluster[] }
  typography: TypographyCandidates
  numeric: NumericScale[]
  gradients: ExactCandidates<GradientValue>
  shadows: ExactCandidates<ShadowValue>
}

export type SnapOutcome = 'exact' | 'auto' | 'pending'

export interface SnapDecision {
  group: ScaleGroup
  key: string
  count: number
  outcome: SnapOutcome
  /** 完全一致或自动归并时为目标候选；待确认时为最近的候选（没有可比候选时为 null） */
  target: string | null
  /** 与目标的差距：色差或数值差；完全一致为 0；没有可比候选时为 null */
  distance: number | null
}

export interface GroupCoverage {
  group: ScaleGroup
  total: number
  exact: number
  auto: number
  pending: number
  coverage: number
}

export interface SnapResult { decisions: SnapDecision[]; coverage: GroupCoverage[]; overall: number }

export interface StructureSample extends SourceRef { width: number; height: number }

export interface StructureGroup {
  /** component.<hash> */
  id: string
  hash: string
  signature: string
  count: number
  nodeCount: number
  /** 出现在多少个不同的屏 */
  frames: number
  pages: string[]
  /** 出现过的屏名，去重，最多 8 个 */
  screens: string[]
  names: { name: string; count: number }[]
  samples: StructureSample[]
  /** 与某个库组件结构一致时为该组件名（疑似拆散的实例） */
  detachedFrom: string | null
}

export interface LibraryUsage { key: string; name: string; instances: number; inLibrary: boolean }

export interface StructureReport {
  candidates: StructureGroup[]
  detached: StructureGroup[]
  libraryUsage: LibraryUsage[]
}

export interface SourceStats {
  fileKey: string
  fileName: string
  role: SourceRole
  pageName: string
  frames: number
  nodes: number
}

export interface CensusStats {
  sources: SourceStats[]
  totalNodes: number
  /** 有 2 个及以上可见子节点、且不在实例内的 FRAME / COMPONENT */
  containers: number
  autoLayoutContainers: number
}

export interface FrameUnbound {
  fileKey: string
  pageName: string
  frameId: string
  frameName: string
  total: number
  unbound: number
}

export interface AnalysisCore {
  stats: CensusStats
  occurrenceCount: number
  boundCount: number
  values: ValueStat[]
  candidates: Candidates
  snap: SnapResult
  structures: StructureReport
  unboundFrames: FrameUnbound[]
}

export interface SourceSummary {
  label: string
  fileKey: string
  fileName: string
  role: SourceRole
  version: string
  pages: string[]
  /** 用到的节点里，不同 fetchedVersion 的去重列表；多于一个说明数据来自多个文件版本 */
  versions: string[]
}

export interface AnalysisResult extends AnalysisCore {
  generatedAt: string
  sources: SourceSummary[]
  /** 节点 id → 截图相对路径（img/xxx.png） */
  images: Record<string, string>
}
