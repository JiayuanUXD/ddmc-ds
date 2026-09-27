import { useState } from 'react'
import type { Demo } from '../contract/index.js'
import { DeviceProvider } from '../device/index.js'
import { Dialog } from './Dialog.js'

function InputDemo() {
  const [value, setValue] = useState('')
  return (
    <DeviceProvider>
      <Dialog
        visible
        title="修改备注"
        actions={[
          { key: 'cancel', text: '取消', tone: 'secondary' },
          { key: 'save', text: '保存' },
        ]}
        onAction={() => {}}
        onClose={() => {}}
      >
        {/* Task 13：ui 的 Input 组件落地后切换为 <Input>；目前用原生 input 组成，只用设计变量样式
         * （bg-page/rounded-6/type-paragraph-16 均来自现有 token），标签用 sr-only 可见文案，
         * 见 rules.md「Task 13 交接」。 */}
        <div className="w-full rounded-6 bg-page p-12">
          <label className="sr-only" htmlFor="ddmc-dialog-demo-input">
            门牌号
          </label>
          <input
            id="ddmc-dialog-demo-input"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="请输入门牌号"
            className="type-paragraph-16 text-secondary w-full border-none bg-transparent outline-none"
          />
        </div>
      </Dialog>
    </DeviceProvider>
  )
}

export const demos: Demo[] = [
  {
    name: 'feedback',
    label: '反馈类（无标题，单按钮全宽）',
    render: () => (
      <DeviceProvider>
        <Dialog
          visible
          description="订单已提交，预计30分钟内送达"
          actions={[{ key: 'ok', text: '知道了' }]}
          onAction={() => {}}
          onClose={() => {}}
        />
      </DeviceProvider>
    ),
  },
  {
    name: 'confirm',
    label: '确认类（标题+正文+双按钮左右平分）',
    render: () => (
      <DeviceProvider>
        <Dialog
          visible
          title="确认删除"
          description="删除后无法恢复"
          actions={[
            { key: 'cancel', text: '取消', tone: 'secondary' },
            { key: 'confirm', text: '确认删除', tone: 'danger' },
          ]}
          onAction={() => {}}
          onClose={() => {}}
        />
      </DeviceProvider>
    ),
  },
  {
    name: 'input',
    label: '输入类（标题+自定义内容+双按钮）',
    render: () => <InputDemo />,
  },
  {
    name: 'stacked',
    label: '双按钮垂直堆叠（文案过长）',
    render: () => (
      <DeviceProvider>
        <Dialog
          visible
          title="提示"
          description="开启后每次进入都会跳过这个页面"
          stackActions
          actions={[
            { key: 'always', text: '不再提示，直接跳过' },
            { key: 'once', text: '仅本次跳过，下次继续提示' },
          ]}
          onAction={() => {}}
          onClose={() => {}}
        />
      </DeviceProvider>
    ),
  },
  {
    name: 'multi-actions',
    label: '3 个以上操作按钮（垂直堆叠）',
    render: () => (
      <DeviceProvider>
        <Dialog
          visible
          title="选择操作"
          actions={[
            { key: 'share', text: '分享' },
            { key: 'report', text: '举报' },
            { key: 'cancel', text: '取消', tone: 'secondary' },
          ]}
          onAction={() => {}}
          onClose={() => {}}
        />
      </DeviceProvider>
    ),
  },
  {
    name: 'scrollable',
    label: '正文可滚动（长文本）',
    render: () => (
      <DeviceProvider>
        <Dialog
          visible
          title="服务条款"
          description="本服务条款内容较长，超出弹窗最大高度后在正文区域内部滚动查看，不会撑高整个弹窗卡片。本服务条款内容较长，超出弹窗最大高度后在正文区域内部滚动查看，不会撑高整个弹窗卡片。本服务条款内容较长，超出弹窗最大高度后在正文区域内部滚动查看。"
          scrollable
          actions={[{ key: 'agree', text: '同意' }]}
          onAction={() => {}}
          onClose={() => {}}
        />
      </DeviceProvider>
    ),
  },
]
