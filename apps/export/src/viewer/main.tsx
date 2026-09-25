import { createRoot } from 'react-dom/client'
import { config } from 'virtual:ddmc-page'
import { Viewer } from './Viewer.js'
import './viewer.css'

document.title = `${config.title} · 叮咚设计系统`

const container = document.getElementById('root')
if (!container) throw new Error('找不到挂载点 #root')

createRoot(container).render(<Viewer />)
