'use client'

import dynamic from 'next/dynamic'

/**
 * The chart library (~110 KB gz) loads after the page instead of with it; the chart sits below the pain map.
 * Recharts measures the browser to draw, so nothing is lost without server rendering.
 */
export const PainChartLazy = dynamic(() => import('./PainChart').then((m) => m.PainChart), {
  ssr: false,
  loading: () => <div className="h-64" aria-hidden />,
})
