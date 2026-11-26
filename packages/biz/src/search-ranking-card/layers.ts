import imgTop from './assets/imgTop.svg'
import imgTop1 from './assets/imgTop1.svg'
import imgTop2 from './assets/imgTop2.svg'
import imgTop3 from './assets/imgTop3.svg'
import img3 from './assets/img3.svg'
import img4 from './assets/img4.svg'
import img5 from './assets/img5.svg'
import img6 from './assets/img6.svg'
export const rankingLayers = [
  [
    { src: imgTop, inset: '0 0 0.99% 0' },
    { src: img3, inset: '22.39% 36.49% 33.25% 38.65%' },
  ],
  [
    { src: imgTop1, inset: '0 0 0.99% 0' },
    { src: img4, inset: '21.62% 30.8% 35.88% 33.33%' },
  ],
  [
    { src: imgTop2, inset: '0 0 0.99% 0' },
    { src: img5, inset: '20% 30.42% 36.56% 36.11%' },
  ],
  [
    { src: imgTop3, inset: '0 0 0.99% 0' },
    { src: img6, inset: '20% 31.87% 37.28% 33.33%' },
  ],
] as const

import wheatLeft from './assets/img.svg'
import wheatRight from './assets/img1.svg'
export const wheatLayers = [
  { src: wheatLeft, inset: '-13.64% 83% 22.73% 7%' },
  { src: wheatRight, inset: '-13.64% 7% 22.73% 83%' },
]

// Figma SqyZjJ4dOJ6cPnzsD5iDFP 12694:8644: native 22×24 Top slots and the 47×21 list badge.
import listBadge from './assets/imgBg.svg'
export const listRankingLayers = rankingLayers
export const listPhotoInsets = ['0 0.57% 0.57% 0','5.25%','-11.13% -3.63% 3.87% -3.63%','0'] as const
export const listBadgeLayers = [{src:listBadge,inset:'0 2.68% 4.64% 2.5%'}] as const
export const listBadgeTextInset = '4.76190476% 11.93% 28.57142857% 11.75%'
