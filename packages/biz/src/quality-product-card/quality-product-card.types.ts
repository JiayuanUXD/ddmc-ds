import type { z } from 'zod'
import type { legacyModuleQualityProductCardProps, legacyQualityProductCardProps, qualityProductCardProps } from './quality-product-card.contract.js'

export type QualityProductData = z.input<typeof qualityProductCardProps>
export type LegacyModuleQualityProductData = z.input<typeof legacyModuleQualityProductCardProps>
export type LegacyQualityProductData = z.input<typeof legacyQualityProductCardProps>
export type QualityRecommendationData = NonNullable<QualityProductData['recommendation']>
export type QualityRecipeData = NonNullable<QualityProductData['recipe']>
export type QualityBubbleData = NonNullable<QualityProductData['bubble']>
