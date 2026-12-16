export interface MetricGradientStop {
  offset: string
  color: string
}

export const METRIC_COLORS = {
  panel: '#151a2d',
  dark: '#050a1d',
  empty: '#343b50',
  navy: '#061160',
  blue: '#4369a5',
  sky: '#78a9c8',
  amber: '#e6a04a',
  coral: '#d66b63',
  gray: '#aaaaaa',
  green: '#67c9a2',
  KP0: '#92D050',
  KP5: '#F6EB14',
  KP6: '#FFC800',
  KP7: '#FF9600',
  KP8: '#FF0000',
  KP9: '#C80000',
  sunEclipse: '#f59e0b',
  moonEclipse: '#fca5a5',
  earthPenumbra: '#1f2937',
  earthUmbra: '#0b0d17',
} as const

export const STANDARD_METRIC_GRADIENT = [
  { offset: '0%', color: METRIC_COLORS.navy },
  { offset: '25%', color: METRIC_COLORS.blue },
  { offset: '50%', color: METRIC_COLORS.sky },
  { offset: '75%', color: METRIC_COLORS.amber },
  { offset: '100%', color: METRIC_COLORS.coral },
] as const satisfies readonly MetricGradientStop[]

export const MONOCHROME_METRIC_GRADIENT = [
  { offset: '0%', color: METRIC_COLORS.navy },
  { offset: '20%', color: METRIC_COLORS.navy },
  { offset: '100%', color: METRIC_COLORS.gray },
] as const satisfies readonly MetricGradientStop[]
