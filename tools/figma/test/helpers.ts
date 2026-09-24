import type { FigmaNode, FigmaPaint, Occurrence, SourceRef, SourceTree } from '../src/types.js'

export function n(type: string, id: string, extra: Partial<FigmaNode> = {}): FigmaNode {
  return { id, name: `${type.toLowerCase()}-${id}`, type, ...extra }
}

export function tree(roots: FigmaNode[], extra: Partial<SourceTree> = {}): SourceTree {
  return {
    fileKey: 'FILE',
    fileName: '测试文件',
    role: 'pages',
    pageId: '0:1',
    pageName: '页面甲',
    roots,
    components: {},
    componentSets: {},
    ...extra,
  }
}

export function solid(r: number, g: number, b: number, extra: Partial<FigmaPaint> = {}): FigmaPaint {
  return { type: 'SOLID', color: { r, g, b, a: 1 }, ...extra }
}

export const REF: SourceRef = {
  fileKey: 'FILE',
  pageName: '页面甲',
  frameId: '1:1',
  frameName: '屏一',
  nodeId: '1:2',
  nodeName: '节点',
}

/** 构造 times 次相同的取值出现 */
export function occ(
  partial: Pick<Occurrence, 'category' | 'prop' | 'key' | 'value'> & Partial<Occurrence>,
  times = 1,
): Occurrence[] {
  return Array.from({ length: times }, () => ({ bound: null, inInstance: false, source: REF, ...partial }))
}
