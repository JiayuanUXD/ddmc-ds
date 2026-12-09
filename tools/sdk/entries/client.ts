import '@ddmc-ds/ui/styles.css'
import { blocks, templates } from '@ddmc-ds/blocks'
import { PageView, type PageViewProps, type Registry } from '@ddmc-ds/page'
import { showToast } from '@ddmc-ds/ui'
import { DeviceShell, type DeviceShellProps } from '@ddmc-ds/ui/device-shell'

export const registry: Registry = { blocks, templates }
export { DeviceShell, PageView, showToast }
export type { DeviceShellProps, PageViewProps, Registry }
