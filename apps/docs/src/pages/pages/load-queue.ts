// 限量并发的加载队列：同时「正在加载」的不超过 limit 个，其余按先后顺序排队，前面的释放了才轮到后面的。
// 页面总览的缩略图用它——每张缩略图都是一个完整的预览应用（生产构建要请求约 250 个文件，开发服务器要近 1000 个），
// 大屏上一次有 6、7 张进入视口附近，同时全开会撑爆浏览器的请求上限（net::ERR_INSUFFICIENT_RESOURCES，实测），
// 后面几张的模块加载失败，留下一块空白。

export interface LoadQueue {
  /**
   * 排队等一个名额，轮到时调用 `start`（有空位时是同步调用的）。返回「释放」函数：加载完（或出错、卸载）时调用，
   * 把名额让给排在后面的；还没轮到就调用，等于取消排队。释放函数可以重复调用，只有第一次生效。
   */
  enqueue(start: () => void): () => void
}

export function createLoadQueue(limit: number): LoadQueue {
  const waiting: (() => void)[] = []
  let loading = 0

  const pump = () => {
    while (loading < limit && waiting.length > 0) {
      loading++
      waiting.shift()!()
    }
  }

  return {
    enqueue(start) {
      let state: 'waiting' | 'loading' | 'released' = 'waiting'
      const turn = () => {
        state = 'loading'
        start()
      }
      waiting.push(turn)
      pump()
      return () => {
        if (state === 'released') return
        if (state === 'waiting') waiting.splice(waiting.indexOf(turn), 1)
        else loading--
        state = 'released'
        pump()
      }
    },
  }
}
