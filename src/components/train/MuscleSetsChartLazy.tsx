'use client'

import dynamic from 'next/dynamic'

/** The chart library loads after the history list instead of with it (see PainChartLazy). */
export const MuscleSetsChartLazy = dynamic(() => import('./MuscleSetsChart').then((m) => m.MuscleSetsChart), {
  ssr: false,
  loading: () => <div className="h-40" aria-hidden />,
})
