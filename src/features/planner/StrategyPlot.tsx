import { useId } from 'react'
import type { Strategy } from '../../domain/model'

const paths: Record<Strategy, string> = {
  terrain: 'M2 25 10 16 15 20 24 6 31 16 36 13 44 24',
  even: 'M2 16H44',
  negative: 'M2 7 L12 10 22 17 33 19 44 25',
  positive: 'M2 25 L12 21 22 14 33 12 44 6',
}

export function StrategyPlot({ strategy }: { strategy: Strategy }) {
  const id = useId()
  return (
    <svg className={`strategy-plot ${strategy}`} aria-hidden="true" viewBox="0 0 46 34" fill="none">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".33" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".035" />
        </linearGradient>
      </defs>
      <path d={paths[strategy] + 'V32H2Z'} fill={`url(#${id})`} />
      <path
        d={paths[strategy]}
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
