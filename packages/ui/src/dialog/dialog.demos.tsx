import { useState } from 'react'
import type { Demo } from '../contract/index.js'
import { DeviceProvider } from '../device/index.js'
import { Input } from '../input/Input.js'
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
        onSelect={() => {}}
        onClose={() => {}}
      >
        {/* Task 13a：改用 ui 的 Input 组件（见 rules.md「决策：输入类结构使用 Input 组件」）。外部可见但视觉隐藏
         * （sr-only）的 <label htmlFor> 关联；Input 自己的盒子样式（bg-page/rounded-6/内边距）
         * 替代了原来临时拼在外层 div 上的同名样式，只需要传 className="w-full" 撑满内容区宽度
         * （Dialog rules.md「决策：卡片内文字区/输入框宽度不重复登记」的同一个 100% 宽度约定）。 */}
        <label className="sr-only" htmlFor="ddmc-dialog-demo-input">
          门牌号
        </label>
        <Input id="ddmc-dialog-demo-input" className="w-full" value={value} onChange={({ value }) => setValue(value)} placeholder="请输入门牌号" />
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
          onSelect={() => {}}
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
          onSelect={() => {}}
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
          onSelect={() => {}}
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
          onSelect={() => {}}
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
          onSelect={() => {}}
          onClose={() => {}}
        />
      </DeviceProvider>
    ),
  },
]
