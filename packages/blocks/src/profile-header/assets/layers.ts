// P3-R20：「我的」页头部的两处叠层位置写成相对容器的百分比，不登记成逐层设计变量（接手 T9）。
// 换算：像素 ÷ 容器边长 × 100，四舍五入到 4 位小数；容器尺寸就是底图素材的原尺寸。
import genderIcon from './icon-gender.svg'

/** 头像右下角的性别角标：ddds src/dev/pages/我的.tsx:206-207，14×14，bottom 0、right -2，相对 48×48 头像容器（上 34/48、右 −2/48、左 36/48） */
export const GENDER_LAYER = { src: genderIcon, inset: '70.8333% -4.1667% 0% 75%' }

/**
 * 会员年限文字叠在灰色角标的胶囊上：角标底图 48×18（member-years-badge.svg，取自 ddds 我的.tsx:92-134 的内联 SVG），
 * 胶囊在 translate(22, 3)（:118），路径外框 25.6767×13（:119），文字原本由 SVG <text> 画在胶囊里（:130-133）。
 * 换算成相对 48×18 的 inset：上 3/18、右 (48−22−25.6767)/48、下 (18−3−13)/18、左 22/48。
 */
export const YEARS_TEXT_INSET = '16.6667% 0.6735% 11.1111% 45.8333%'
