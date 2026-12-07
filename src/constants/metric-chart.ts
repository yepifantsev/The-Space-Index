export interface MetricGradientStop {
  offset: string
  color: string
}

export const METRIC_COLORS = {
  empty: '#343b50',
  navy: '#061160',
  blue: '#4369a5',
  sky: '#78a9c8',
  amber: '#e6a04a',
  coral: '#d66b63',
  gray: '#aaaaaa',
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
