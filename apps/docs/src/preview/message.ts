// postMessage 的消息类型名，PreviewComponent（preview.html 入口，iframe 内部）与 ComponentPage
// （文档站外壳，main.tsx 入口）两侧都要用到——单独放一个不含任何组件实现的小文件，两个构建入口都
// 可以引用它而不会因此互相牵连对方的重量级依赖（组件实现、antd-mobile）。
export const PREVIEW_HEIGHT_MESSAGE = 'ddmc-preview-height'
