// 虚拟模块的依赖文件登记：开发服务器下，改了虚拟模块读过的磁盘文件（page.json、示例文件、截图基准图……），
// 虚拟模块要跟着重新求值。Vite 靠 this.addWatchFile 知道模块依赖了哪些文件：登记后，这些文件进入模块图，
// 文件一改，依赖它们的模块就失效，并沿着引用它的模块向上做热更新。
//
// 登记必须放在插件的 transform() 里，不能放在 load() 里（Vite 8.3 实测）。开发流水线对一个还没有模块图
// 节点的模块，是先调 load()、返回之后才建节点，load() 里登记的文件在首次求值时无处可挂——实测（楼层用法
// 模块，读 7 个 page.json）首次求值后模块记录的依赖文件数是 0，手动让它失效再求值第二次才变成 7；而
// 开发服务器里没有任何东西会触发第二次求值，所以改文件不会刷新。transform() 执行时节点已经存在，
// 在这里登记首次求值就生效。
//
// 用法：load() 里用 track 包住读文件的逻辑（把 record 传给各 collectXxx 的 onRead），transform() 里在
// 命中自己的虚拟模块时调用 register(this)。track 每次求值用一个新的集合，读完才整体替换「最近一次」，
// 两个环境同时求值也不会看到读了一半的记录，也不会留下已删除文件的旧路径（Vite 的 import 分析会解析
// 每个登记的路径，路径不存在时报 "Failed to resolve import"）。
export interface DepTracker {
  /** 跑一遍 collect，把它通过 record 报告的文件记为最近一次求值读过的文件，返回 collect 的结果 */
  track<T>(collect: (record: (file: string) => void) => T | Promise<T>): Promise<T>
  /** 在 transform() 里调用：把最近一次求值读过的文件都登记为依赖 */
  register(ctx: { addWatchFile(file: string): void }): void
}

export function createDepTracker(): DepTracker {
  let latest: ReadonlySet<string> = new Set()
  return {
    async track(collect) {
      const files = new Set<string>()
      const result = await collect((file) => files.add(file))
      latest = files
      return result
    },
    register(ctx) {
      for (const file of latest) ctx.addWatchFile(file)
    },
  }
}
