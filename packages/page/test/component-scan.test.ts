// buildComponentDirIndex 的单元测试（阶段 3 任务 3）：清单/图标子集此前各自（或共用同一处
// 文件系统扫描）猜测组件目录，三处正则/目录猜测合并成从契约 `source` 字段直接推导这一处。
// 这里直接验证：拿仓库里全部真实契约（ui、biz、blocks、模板）跑一遍，索引里每一条都恰好等于
// 该契约自己的 `source` 字段（相对仓库根拼出的绝对路径），不依赖文件系统上实际有没有这个目录——
// 索引只是一次纯数据推导，不作 fs 校验（fs 校验交给别处：目录结构确实缺失时，后续读取该目录
// 源码的调用会自然读到空文本，不会在这一步失败）。
import { fileURLToPath } from 'node:url'
import { contracts as bizContracts } from '@ddmc-ds/biz/contracts'
import { blockContracts, templateContracts } from '@ddmc-ds/blocks/contracts'
import { contracts as uiContracts } from '@ddmc-ds/ui/contracts'
import { describe, expect, it } from 'vitest'
import { buildComponentDirIndex } from '../scripts/component-scan.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

const allContracts = [...uiContracts, ...bizContracts, ...Object.values(blockContracts), ...Object.values(templateContracts)]

describe('buildComponentDirIndex：单一推导，索引与全部契约的 source 字段一致', () => {
  it('仓库里的每个契约（ui/biz/blocks/模板）在索引里都能查到，且值恰好是 repoRoot 拼上它自己的 source', () => {
    const index = buildComponentDirIndex(allContracts, REPO_ROOT)
    expect(allContracts.length).toBeGreaterThan(0)
    for (const c of allContracts) {
      expect(index.get(c.name)).toBe(`${REPO_ROOT}${c.source}`)
    }
  })

  it('索引条目数等于契约数（名字不重复、没有相互覆盖）', () => {
    const index = buildComponentDirIndex(allContracts, REPO_ROOT)
    expect(index.size).toBe(allContracts.length)
  })

  it('举例验证几个具体契约（与 manifest.test.ts 里断言过的 source 字段一致）', () => {
    const index = buildComponentDirIndex(allContracts, REPO_ROOT)
    expect(index.get('Button')).toBe(`${REPO_ROOT}packages/ui/src/button`)
    expect(index.get('CouponList')).toBe(`${REPO_ROOT}packages/blocks/src/coupon-list`)
  })

  it('空契约列表得到空索引', () => {
    expect(buildComponentDirIndex([], REPO_ROOT).size).toBe(0)
  })
})
