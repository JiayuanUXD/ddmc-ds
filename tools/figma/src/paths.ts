import { fileURLToPath } from 'node:url'

/** tools/figma/ */
export const TOOL_ROOT = fileURLToPath(new URL('../', import.meta.url))
/** 仓库根目录 */
export const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
