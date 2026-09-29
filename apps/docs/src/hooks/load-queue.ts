// 限量并发的加载队列：同时「正在加载」的不超过 limit 个，其余按先后顺序排队，前面的释放了才轮到后面的。
// 预览 iframe 经它排队（见 usePreviewLoadSlot.ts）：每个预览都是一个完整的预览应用，一起开会撑爆浏览器对一个渲染进程同时进行的请求数的
// 上限（net::ERR_INSUFFICIENT_RESOURCES，实测），后面几个预览的模块加载失败，留下一块空白。

export interface LoadQueue {
  /**
   * 排队等一个名额，轮到时调用 `start`（有空位时是同步调用的）。返回「释放」函数：加载完（或出错、卸载）时调用，
   * 把名额让给排在后面的；还没轮到就调用，等于取消排队。释放函数可以重复调用，只有第一次生效。
   */
  enqueue(start: () => void): () => void
}

export interface LoadQueueOptions {
  /**
   * 一个名额最多占多久（毫秒），从轮到时算起。到时只归还名额、让排在后面的开始，不打断这一个的加载——防止一次永远完成不了的
   * 加载（服务器或连接挂住，load 永远不来）一直占着名额，后面的全都卡住。不给就不限时。
   */
  maxHoldMs?: number
}

export function createLoadQueue(limit: number, { maxHoldMs }: LoadQueueOptions = {}): LoadQueue {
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
      let holdTimer: ReturnType<typeof setTimeout> | undefined
      const release = () => {
        if (state === 'released') return
        if (state === 'waiting') waiting.splice(waiting.indexOf(turn), 1)
        else loading--
        state = 'released'
        clearTimeout(holdTimer)
        pump()
      }
      const turn = () => {
        state = 'loading'
        if (maxHoldMs !== undefined) holdTimer = setTimeout(release, maxHoldMs)
        start()
      }
      waiting.push(turn)
      pump()
      return release
    },
  }
}
