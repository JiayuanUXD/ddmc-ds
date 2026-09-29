// 只做一件事：把 Icon 从 @ddmc-ds/ui 主入口转出来，供 ShellIcon 按需加载。单独成文件，
// 让打包器把 Icon 及其图标数据切成一个按需 chunk，外壳首屏不带它（实测直接引入首屏 +120 KB）。
export { Icon } from '@ddmc-ds/ui'
