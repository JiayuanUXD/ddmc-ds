// 构建期截取的示例名，必须与运行时 demos 数组的示例名一一对应（顺序也一致），且每个都有代码。
import { describe, expect, it } from 'vitest'
import { loadDemoSources } from '../../src/data/component-loaders.js'
import { allContracts } from '../../src/data/contracts.js'
import { allDemos } from '../../src/data/demos.js'

describe('示例代码：构建期截取与运行时示例一一对应', () => {
  it('每个契约的示例名与截取结果完全一致，且代码非空', async () => {
    for (const contract of allContracts) {
      const sources = await loadDemoSources(contract.source)
      const runtimeNames = (allDemos[contract.name] ?? []).map((d) => d.name)
      expect(Object.keys(sources), contract.name).toEqual(runtimeNames)
      for (const name of runtimeNames) expect(sources[name]?.trim(), `${contract.name}/${name}`).toBeTruthy()
    }
  })
})
