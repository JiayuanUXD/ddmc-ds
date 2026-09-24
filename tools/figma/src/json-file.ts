import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

/** 读取并 JSON.parse；解析失败时报出中文错误，带上文件路径与原始报错 */
export function readJsonFile<T>(path: string, label: string): T {
  const raw = readFileSync(path, 'utf8')
  try {
    return JSON.parse(raw) as T
  } catch (e) {
    throw new Error(`${label} 不是合法的 JSON：${path}\n${(e as Error).message}`)
  }
}

/** 原子写入：先写 <path>.tmp 再改名，避免进程中途退出留下半个文件 */
export function writeJsonAtomic(path: string, data: unknown, pretty = false): void {
  mkdirSync(dirname(path), { recursive: true })
  const tmp = `${path}.tmp`
  writeFileSync(tmp, pretty ? `${JSON.stringify(data, null, 2)}\n` : JSON.stringify(data))
  renameSync(tmp, path)
}
