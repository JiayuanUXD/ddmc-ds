import type { PendingItem } from './pending.js'

/** 各阶段固定要确认的项（与普查结果无关） */
export const SEEDS: Record<number, PendingItem[]> = {
  0: [
    {
      id: 'rules.snap',
      phase: 0,
      kind: 'rule',
      title: '取舍规则',
      summary:
        '颜色色差 < 2 且透明度一致时自动归并；间距、控件尺寸、圆角、行高相差 ≤ 1px 自动归并；' +
        '字号、字重、描边宽度、渐变、阴影、平滑度、透明度、模糊不自动归并；0 和负值不自动归并；候选阶梯的最低出现次数为 3。',
      ref: 'tools/figma/snap-rules.json',
    },
    {
      id: 'rules.lintExemptions',
      phase: 0,
      kind: 'rule',
      title: '写死数值检查的豁免清单',
      summary:
        '允许百分比、0、auto 等关键字，以及 flex、order、aspectRatio 等无单位属性；示例文件、测试文件不检查；其余写死的颜色、长度、Tailwind 任意值和对原始值的直接引用一律拦截。',
      ref: 'tools/token-lint/exemptions.json',
    },
    {
      id: 'conventions.naming',
      phase: 0,
      kind: 'convention',
      title: '命名规范 v1',
      summary: '代码标识用英文、中文作显示名；设计变量路径「类别.用途.变体.状态」；各平台名字转换；色阶、语义用途词与字重名称表。',
      ref: 'docs/conventions/naming.md',
    },
  ],
}
