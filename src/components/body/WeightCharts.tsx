'use client'

import {
  CartesianGrid,
  ComposedChart,
  Line,
  LineChart,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { TrendPoint } from '@/lib/body/weight'

/** The weight page's charts, in their own file so the chart library loads after the page (see WeightTracker). */
const TREND = '#5ee7ff'
const DAILY = '#7f8e9c'
const AXIS = '#7f8e9c'
const GRID = 'rgba(255,255,255,0.06)'

type Common = {
  domain: { lo: number; hi: number; ticks: number[] }
  formatDate: (iso: string, long?: boolean) => string
  format: (n: number) => string
}

export function TrendChart({
  data,
  domain,
  formatDate,
  format,
  labels,
}: Common & { data: TrendPoint[]; labels: { trend: string; daily: string } }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={data} margin={{ left: -6, right: 10, top: 8 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis
          dataKey="date"
          tickFormatter={(d) => formatDate(d)}
          stroke={AXIS}
          fontSize={11.5}
          tickLine={false}
          interval="preserveStartEnd"
          minTickGap={22}
        />
        <YAxis
          stroke={AXIS}
          fontSize={11.5}
          tickLine={false}
          axisLine={false}
          width={44}
          domain={[domain.lo, domain.hi]}
          ticks={domain.ticks}
        />
        <Tooltip
          cursor={{ stroke: 'rgba(255,255,255,0.18)', strokeWidth: 1 }}
          content={({ active, payload }) => {
            const p = active && (payload?.[0]?.payload as TrendPoint | undefined)
            if (!p) return null
            return (
              <div className="border-line-strong bg-ink-3 rounded-xl border px-3 py-2 text-[12.5px] shadow-lg">
                <p className="text-subtle">{formatDate(p.date, true)}</p>
                <p className="mt-0.5 font-mono text-[14px]">
                  {labels.trend} {format(p.trend)} kg
                </p>
                <p className="text-muted">
                  {labels.daily}: {format(p.weightKg)} kg
                </p>
              </div>
            )
          }}
        />
        <Scatter dataKey="weightKg" fill={DAILY} shape={<Dot />} isAnimationActive={false} />
        <Line
          type="monotone"
          dataKey="trend"
          stroke={TREND}
          strokeWidth={2.5}
          dot={false}
          activeDot={{ r: 5, strokeWidth: 2, stroke: '#0b0f14', fill: TREND }}
          isAnimationActive={false}
        />
      </ComposedChart>
    </ResponsiveContainer>
  )
}

export function WaistChart({
  data,
  domain,
  formatDate,
  format,
}: Common & { data: { date: string; waist: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ left: -6, right: 10, top: 8 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis
          dataKey="date"
          tickFormatter={(d) => formatDate(d)}
          stroke={AXIS}
          fontSize={11.5}
          tickLine={false}
          interval="preserveStartEnd"
          minTickGap={22}
        />
        <YAxis
          stroke={AXIS}
          fontSize={11.5}
          tickLine={false}
          axisLine={false}
          width={44}
          domain={[domain.lo, domain.hi]}
          ticks={domain.ticks}
        />
        <Tooltip
          cursor={{ stroke: 'rgba(255,255,255,0.18)', strokeWidth: 1 }}
          content={({ active, payload }) => {
            const p = active && (payload?.[0]?.payload as { date: string; waist: number } | undefined)
            if (!p) return null
            return (
              <div className="border-line-strong bg-ink-3 rounded-xl border px-3 py-2 text-[12.5px] shadow-lg">
                <p className="text-subtle">{formatDate(p.date, true)}</p>
                <p className="mt-0.5 font-mono text-[14px]">{format(p.waist)} cm</p>
              </div>
            )
          }}
        />
        <Line
          type="monotone"
          dataKey="waist"
          stroke={TREND}
          strokeWidth={2}
          dot={{ r: 4, strokeWidth: 2, stroke: '#0b0f14', fill: TREND }}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

/** Daily weigh-in marker: small, muted, with a surface ring so the trend line reads on top. */
function Dot(props: { cx?: number; cy?: number }) {
  if (props.cx === undefined || props.cy === undefined) return null
  return <circle cx={props.cx} cy={props.cy} r={3} fill={DAILY} stroke="#0b0f14" strokeWidth={1.5} />
}
