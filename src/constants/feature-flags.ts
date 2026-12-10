// src/constants/feature-flags.ts
export const FEATURE_FLAGS = {
  // Set to false to disable fetching, formatting, and panel rendering
  astronomicalSeeing: false,
  jetStreamSpeed: true,
} as const satisfies Record<string, boolean>

export type FeatureFlag = keyof typeof FEATURE_FLAGS

export function isFeatureEnabled(flag: FeatureFlag): boolean {
  return FEATURE_FLAGS[flag]
}
