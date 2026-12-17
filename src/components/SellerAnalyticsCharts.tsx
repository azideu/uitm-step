import { Link } from '@tanstack/react-router'
import { BarChart3, Plus, TrendingUp } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { formatRm } from '../lib/uitm'
import type { SellerAnalytics } from '../server/dashboard'

const CHART_WIDTH = 520
const CHART_HEIGHT = 200
const PAD_LEFT = 54
const PAD_RIGHT = 20
const PAD_TOP = 18
const PAD_BOTTOM = 32
const PLOT_WIDTH = CHART_WIDTH - PAD_LEFT - PAD_RIGHT
const PLOT_HEIGHT = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM

function computeNiceMax(maxValue: number): number {
  if (maxValue <= 0) return 100
  const padded = maxValue * 1.15
  if (padded <= 100) return Math.ceil(padded / 20) * 20
  if (padded <= 500) return Math.ceil(padded / 50) * 50
  return Math.ceil(padded / 100) * 100
}

export function SellerAnalyticsCharts({
  analytics,
}: {
  analytics: SellerAnalytics
}) {
  const points = analytics.monthlyEarnings
  const defaultActiveIdx = (() => {
    for (let i = points.length - 1; i >= 0; i -= 1) {
      if (points[i].amount > 0) return i
    }
    return Math.max(0, points.length - 1)
  })()

  const [activeIdx, setActiveIdx] = useState(defaultActiveIdx)
  const safeIdx = Math.min(Math.max(activeIdx, 0), Math.max(0, points.length - 1))
  const activePoint = points[safeIdx]

  const rawMax = Math.max(0, ...points.map((p) => p.amount))
  const yMax = computeNiceMax(rawMax)
  const hasAnyMonthlyRevenue = rawMax > 0

  const coords = points.map((pt, idx) => {
    const x =
      points.length > 1
        ? PAD_LEFT + (idx / (points.length - 1)) * PLOT_WIDTH
        : PAD_LEFT + PLOT_WIDTH / 2
    const y = PAD_TOP + PLOT_HEIGHT - (pt.amount / yMax) * PLOT_HEIGHT
    return { ...pt, x, y, idx }
  })

  const linePointsAttr = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ')
  const areaPointsAttr =
    coords.length > 0
      ? `${coords[0].x.toFixed(1)},${(PAD_TOP + PLOT_HEIGHT).toFixed(1)} ${linePointsAttr} ${coords[coords.length - 1].x.toFixed(1)},${(PAD_TOP + PLOT_HEIGHT).toFixed(1)}`
      : ''

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    value: Math.round(yMax * ratio),
    y: PAD_TOP + PLOT_HEIGHT - ratio * PLOT_HEIGHT,
  }))

  const maxGigRevenue = Math.max(
    0,
    ...analytics.gigPerformance.map((g) => g.revenue),
  )

  return (
    <section
      aria-label="Seller earnings and listing analytics"
      className="mt-6 grid gap-5 lg:grid-cols-2"
    >
      {/* Monthly Earnings Trend */}
      <Card className="gap-0 border border-[#DCD3EC] bg-white p-5 ring-0">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[#330066]" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-[#14111D]">
                Monthly Earnings
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[#4B3D60]">
              Last 6 months across paid, delivered, and completed orders
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="rounded-lg border border-[#E2DAEE] bg-[#F1F8F5] px-2.5 py-1">
              <span className="text-[#4B3D60]">Cleared: </span>
              <span className="font-mono font-bold text-[#0B5E48] tabular-nums">
                {formatRm(analytics.clearedEarnings)}
              </span>
            </div>
            <div className="rounded-lg border border-[#E2DAEE] bg-[#FAF9FC] px-2.5 py-1">
              <span className="text-[#4B3D60]">In Progress: </span>
              <span className="font-mono font-bold text-[#330066] tabular-nums">
                {formatRm(analytics.pendingClearance)}
              </span>
            </div>
          </div>
        </div>

        {activePoint && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2DAEE] bg-[#FAF9FC] px-3 py-1.5 text-xs">
            <span className="font-semibold text-[#1B112B]">
              {activePoint.label}
            </span>
            <span className="font-mono font-bold text-[#330066] tabular-nums">
              {formatRm(activePoint.amount)} · {activePoint.orderCount}{' '}
              {activePoint.orderCount === 1 ? 'order' : 'orders'}
            </span>
          </div>
        )}

        <div className="mt-3 w-full">
          <svg
            viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
            role="img"
            aria-label="Monthly seller earnings for the last 6 months"
            className="h-48 w-full overflow-visible"
          >
            {yTicks.map((tick) => (
              <g key={tick.value}>
                <line
                  x1={PAD_LEFT}
                  y1={tick.y}
                  x2={CHART_WIDTH - PAD_RIGHT}
                  y2={tick.y}
                  stroke="#E2DAEE"
                  strokeDasharray={tick.value === 0 ? undefined : '4 4'}
                  strokeWidth={1}
                />
                <text
                  x={PAD_LEFT - 8}
                  y={tick.y + 4}
                  textAnchor="end"
                  fill="#65577B"
                  fontSize="11"
                  fontFamily="JetBrains Mono, ui-monospace, monospace"
                >
                  {tick.value === 0 ? 'RM 0' : `RM ${tick.value}`}
                </text>
              </g>
            ))}

            {areaPointsAttr && (
              <polygon
                points={areaPointsAttr}
                fill="#330066"
                fillOpacity={0.08}
              />
            )}

            {linePointsAttr && (
              <polyline
                fill="none"
                stroke="#330066"
                strokeWidth={2.5}
                strokeLinejoin="round"
                strokeLinecap="round"
                points={linePointsAttr}
              />
            )}

            {coords.map((pt) => {
              const isActive = pt.idx === safeIdx
              return (
                <g
                  key={pt.monthKey}
                  tabIndex={0}
                  role="button"
                  aria-label={`${pt.label}: ${formatRm(pt.amount)} (${pt.orderCount} ${pt.orderCount === 1 ? 'order' : 'orders'})`}
                  onMouseEnter={() => setActiveIdx(pt.idx)}
                  onFocus={() => setActiveIdx(pt.idx)}
                  className="cursor-pointer outline-none"
                >
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={14}
                    fill="transparent"
                  />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isActive ? 5.5 : 4}
                    fill={isActive ? '#FFD700' : '#FFFFFF'}
                    stroke="#330066"
                    strokeWidth={isActive ? 2.5 : 2}
                  />
                  <text
                    x={pt.x}
                    y={CHART_HEIGHT - 8}
                    textAnchor="middle"
                    fill={isActive ? '#330066' : '#4B3D60'}
                    fontWeight={isActive ? 700 : 500}
                    fontSize="12"
                  >
                    {pt.shortLabel}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>

        {!hasAnyMonthlyRevenue && (
          <p className="mt-1 text-center text-xs text-[#65577B]">
            Paid and completed orders will chart here month by month.
          </p>
        )}
      </Card>

      {/* Revenue by Active Listing */}
      <Card className="gap-0 border border-[#DCD3EC] bg-white p-5 ring-0">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#330066]" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-[#14111D]">
                Revenue by Listing
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[#4B3D60]">
              Top active flyers ranked by paid &amp; completed revenue
            </p>
          </div>
          <span className="font-mono text-xs font-semibold text-[#65577B]">
            Top 5
          </span>
        </div>

        {analytics.gigPerformance.length > 0 ? (
          <ul className="mt-5 space-y-4">
            {analytics.gigPerformance.map((gig) => {
              const rawPct =
                maxGigRevenue > 0 ? (gig.revenue / maxGigRevenue) * 100 : 0
              const widthPct = gig.revenue > 0 ? Math.max(6, Math.round(rawPct)) : 0
              return (
                <li key={gig.gigId} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <Link
                      to="/gigs/$gigId"
                      params={{ gigId: String(gig.gigId) }}
                      className="truncate text-sm font-semibold text-[#1B112B] hover:text-[#330066] hover:underline"
                    >
                      {gig.title}
                    </Link>
                    <span className="shrink-0 font-mono text-xs font-bold text-[#330066] tabular-nums">
                      {formatRm(gig.revenue)}{' '}
                      <span className="font-normal text-[#65577B]">
                        ({gig.orderCount})
                      </span>
                    </span>
                  </div>
                  <div
                    className="h-2.5 w-full overflow-hidden rounded-full bg-[#F2EFF7]"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full rounded-full bg-[#330066] transition-[width] duration-200"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
        ) : (
          <div className="mt-6 rounded-xl border border-dashed border-[#DCD3EC] bg-[#FAF9FC] p-6 text-center">
            <p className="text-sm font-semibold text-[#14111D]">
              No active service flyers yet
            </p>
            <p className="mt-1 text-xs text-[#4B3D60]">
              Publish a gig to track earnings across each listing here.
            </p>
            <Button
              asChild
              size="sm"
              className="mt-4 rounded-full px-4 text-xs font-bold"
            >
              <Link to="/gigs/new">
                <Plus className="h-3.5 w-3.5" />
                Post your first gig
              </Link>
            </Button>
          </div>
        )}
      </Card>
    </section>
  )
}
