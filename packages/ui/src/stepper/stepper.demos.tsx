import type { Demo } from '../contract/index.js'
import { Stepper } from './Stepper.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '大·默认',
    render: () => <Stepper defaultValue={5} onChange={() => {}} />,
  },
  {
    name: 'min-reached',
    label: '大·无法减少',
    render: () => <Stepper defaultValue={1} min={1} onChange={() => {}} />,
  },
  {
    name: 'max-reached',
    label: '大·无法增加',
    render: () => <Stepper defaultValue={10} max={10} onChange={() => {}} />,
  },
  {
    name: 'disabled',
    label: '大·禁用',
    render: () => <Stepper defaultValue={3} disabled onChange={() => {}} />,
  },
  {
    name: 'small-default',
    label: '小·默认',
    render: () => <Stepper size="small" defaultValue={5} onChange={() => {}} />,
  },
  {
    name: 'small-min-reached',
    label: '小·无法减少',
    render: () => <Stepper size="small" defaultValue={1} min={1} onChange={() => {}} />,
  },
  {
    name: 'small-max-reached',
    label: '小·无法增加',
    render: () => <Stepper size="small" defaultValue={10} max={10} onChange={() => {}} />,
  },
  {
    name: 'small-disabled',
    label: '小·禁用',
    render: () => <Stepper size="small" defaultValue={3} disabled onChange={() => {}} />,
  },
]
