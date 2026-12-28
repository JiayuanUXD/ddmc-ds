import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { productQualityDetailBlock } from './index.js'
export const demos: Demo[] = [{ name: 'default', label: '品质之爱默认态', render: () => productQualityDetailBlock.render({}, demoBlockContext('qualityDetail')) }]
