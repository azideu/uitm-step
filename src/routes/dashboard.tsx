import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table'
import {
  CheckCircle2,
  Eye,
  Loader2,
  MessageSquare,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  Search,
  Star,
  X,
} from 'lucide-react'
import { Fragment, useMemo, useState } from 'react'
import { z } from 'zod'
import { Alert, AlertAction, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { Footer } from '../components/Footer'
import { Navbar } from '../components/Navbar'
import { SellerAnalyticsCharts } from '../components/SellerAnalyticsCharts'
import { formatRm, shortCampusName } from '../lib/uitm'
import {
  type DashboardGigRow,
  type DashboardOrderRow,
  getDashboardData,
} from '../server/dashboard'
import { toggleGigStatus } from '../server/gigs'
import { submitOrderReview, transitionOrderStatus } from '../server/orders'

const dashboardSearchSchema = z.object({
  mode: z.enum(['buying', 'selling']).optional().catch(undefined),
  search: z.string().optional().catch(undefined),
  status: z
    .enum(['', 'pending', 'paid', 'delivered', 'complete', 'cancelled'])
    .optional()
    .catch(''),
})

export const Route = createFileRoute('/dashboard')({
  validateSearch: (search) => dashboardSearchSchema.parse(search),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData({
      queryKey: ['dashboard-data', context.currentUser?.userId ?? null],
      queryFn: () => getDashboardData(),
    })
  },
  component: DashboardPage,
})

const STATUS_BADGE_MAP: Record<DashboardOrderRow['status'], string> = {
  pending: 'border-[#B89200]/40 bg-[#FFFBE8] text-[#8A6D00]',
  paid: 'border-[#330066]/30 bg-[#F2EFF7] text-[#330066]',
  delivered: 'border-[#4F1A85]/35 bg-[#F4F1FA] text-[#4F1A85]',
  complete: 'border-[#0F7B5F]/35 bg-[#F1F8F5] text-[#0B5E48]',
  cancelled: 'border-[#DCD3EC] bg-[#FAF9FC] text-[#65577B]',
}

const STATUS_FILTERS: Array<{
  value: '' | DashboardOrderRow['status']
  label: string
}> = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'paid', label: 'Paid' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'complete', label: 'Complete' },
  { value: 'cancelled', label: 'Cancelled' },
]

function InlineReviewComposer({
  order,
  isPending,
  error,
  onSubmit,
  onCancel,
}: {
  order: DashboardOrderRow
  isPending: boolean
  error: string | null
  onSubmit: (rating: number, reviewText: string) => void
  onCancel: () => void
}) {
  const [rating, setRating] = useState(5)
  const [reviewText, setReviewText] = useState('')
  const [validationError, setValidationError] = useState<string | null>(null)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = reviewText.trim()
    if (trimmed.length < 10) {
      setValidationError('Share at least 10 characters about the work delivered.')
      return
    }
    setValidationError(null)
    onSubmit(rating, trimmed)
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border border-[#DCD3EC] bg-[#FAF9FC] p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-bold text-[#330066]">
          Review Order #{order.orderId} · {order.gigTitle}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={onCancel}
          className="text-xs font-semibold text-[#65577B] hover:text-[#330066]"
        >
          <X className="h-3.5 w-3.5" />
          Close
        </Button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-[#4B3D60]">Rating:</span>
        <div className="inline-flex items-center gap-1" role="group" aria-label="Star rating">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRating(value)}
              aria-label={`${value} ${value === 1 ? 'star' : 'stars'}`}
              aria-pressed={rating === value}
              className="cursor-pointer rounded p-1 transition-colors hover:bg-white"
            >
              <Star
                className={`h-5 w-5 ${
                  value <= rating
                    ? 'fill-[#D99B00] text-[#D99B00]'
                    : 'text-[#C7B9DF]'
                }`}
              />
            </button>
          ))}
        </div>
        <span className="font-mono text-xs font-bold text-[#330066] tabular-nums">
          {rating}.0 / 5
        </span>
      </div>

      <div className="mt-3">
        <div className="mb-1.5 flex items-center justify-between">
          <Label
            htmlFor={`review-text-${order.orderId}`}
            className="text-xs font-semibold text-[#1B112B]"
          >
            Your Review
          </Label>
          <span className="font-mono text-xs text-[#65577B] tabular-nums">
            {reviewText.trim().length}/1000
          </span>
        </div>
        <Textarea
          id={`review-text-${order.orderId}`}
          rows={3}
          maxLength={1000}
          value={reviewText}
          onChange={(e) => setReviewText(e.target.value)}
          placeholder="How was the communication, turnaround time, and final deliverable?"
          className="bg-white p-3 text-[#14111D]"
        />
      </div>

      {(validationError || error) && (
        <Alert
          variant="destructive"
          className="mt-2 rounded-lg border-rose-300 bg-rose-50"
        >
          <AlertDescription className="text-xs font-semibold text-rose-800">
            {validationError || error}
          </AlertDescription>
        </Alert>
      )}

      <div className="mt-3 flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onCancel}
          className="rounded-full border-[#DCD3EC] bg-white px-4 text-xs font-semibold text-[#4B3D60]"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          size="sm"
          disabled={isPending}
          className="rounded-full px-5 text-xs font-bold"
        >
          {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          {isPending ? 'Publishing...' : 'Publish Review'}
        </Button>
      </div>
    </form>
  )
}

function OrderActionCell({
  order,
  mode,
  confirmCancelOrderId,
  setConfirmCancelOrderId,
  reviewOrderId,
  setReviewOrderId,
  pendingOrderId,
  onTransition,
}: {
  order: DashboardOrderRow
  mode: 'buying' | 'selling'
  confirmCancelOrderId: number | null
  setConfirmCancelOrderId: (id: number | null) => void
  reviewOrderId: number | null
  setReviewOrderId: (id: number | null) => void
  pendingOrderId: number | null
  onTransition: (orderId: number, action: 'cancel' | 'deliver' | 'complete') => void
}) {
  const isBusy = pendingOrderId === order.orderId
  const counterpartyId = mode === 'buying' ? order.sellerId : order.buyerId
  const messageButton = (
    <Button
      asChild
      variant="outline"
      size="xs"
      className="h-7 rounded-full border-[#DCD3EC] bg-white px-2.5 text-xs font-semibold text-[#330066] hover:border-[#330066] hover:bg-[#F2EFF7] hover:text-[#330066]"
    >
      <Link to="/chat" search={{ user: counterpartyId }}>
        <MessageSquare className="h-3 w-3" />
        Chat
      </Link>
    </Button>
  )

  if (mode === 'buying') {
    if (order.status === 'pending') {
      if (confirmCancelOrderId === order.orderId) {
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              variant="destructive"
              size="xs"
              disabled={isBusy}
              onClick={() => onTransition(order.orderId, 'cancel')}
              className="rounded-full bg-rose-700 px-3 text-xs font-bold text-white hover:bg-rose-800"
            >
              {isBusy ? 'Cancelling...' : 'Confirm Cancel'}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="xs"
              disabled={isBusy}
              onClick={() => setConfirmCancelOrderId(null)}
              className="rounded-full border-[#DCD3EC] bg-white px-3 text-xs font-semibold text-[#4B3D60]"
            >
              Keep
            </Button>
          </div>
        )
      }
      return (
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild size="sm" className="rounded-full px-3.5 text-xs font-bold">
            <Link
              to="/checkout/$orderId"
              params={{ orderId: String(order.orderId) }}
            >
              Pay Now
            </Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setConfirmCancelOrderId(order.orderId)}
            className="rounded-full border-[#DCD3EC] bg-white px-3 text-xs font-semibold text-[#4B3D60] hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
          >
            Cancel
          </Button>
        </div>
      )
    }

    if (order.status === 'paid') {
      return (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#4B3D60]">
            In progress with seller
          </span>
          {messageButton}
        </div>
      )
    }

    if (order.status === 'delivered') {
      return (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            disabled={isBusy}
            onClick={() => onTransition(order.orderId, 'complete')}
            className="rounded-full bg-[#0B5E48] px-3.5 text-xs font-bold text-white hover:bg-[#094D3B]"
          >
            {isBusy ? 'Confirming...' : 'Confirm Complete'}
          </Button>
          {messageButton}
        </div>
      )
    }

    if (order.status === 'complete') {
      if (order.hasReview) {
        return (
          <Badge
            variant="outline"
            className="border-[#0F7B5F]/30 bg-[#F1F8F5] px-2.5 py-1 font-mono text-xs font-bold text-[#0B5E48]"
          >
            <Star className="h-3 w-3 fill-[#D99B00] text-[#D99B00]" />
            Reviewed · {order.reviewRating}.0
          </Badge>
        )
      }
      const isOpen = reviewOrderId === order.orderId
      return (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setReviewOrderId(isOpen ? null : order.orderId)}
          className="rounded-full border-[#330066] bg-white px-3.5 text-xs font-bold text-[#330066] hover:bg-[#F2EFF7] hover:text-[#330066]"
        >
          {isOpen ? 'Close Review' : 'Leave Review'}
        </Button>
      )
    }

    return <span className="text-xs text-[#65577B]">Closed</span>
  }

  // Selling mode actions
  if (order.status === 'pending') {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-[#8A6D00]">
          Awaiting buyer payment
        </span>
        {messageButton}
      </div>
    )
  }

  if (order.status === 'paid') {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          disabled={isBusy}
          onClick={() => onTransition(order.orderId, 'deliver')}
          className="rounded-full px-3.5 text-xs font-bold"
        >
          {isBusy ? 'Updating...' : 'Mark Delivered'}
        </Button>
        {messageButton}
      </div>
    )
  }

  if (order.status === 'delivered') {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-[#4B3D60]">
          Awaiting buyer confirmation
        </span>
        {messageButton}
      </div>
    )
  }

  if (order.status === 'complete') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5E48]">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Completed
      </span>
    )
  }

  return <span className="text-xs text-[#65577B]">Cancelled</span>
}

const columnHelper = createColumnHelper<DashboardOrderRow>()

function OrdersSection({
  rows,
  allRowsCount,
  mode,
  confirmCancelOrderId,
  setConfirmCancelOrderId,
  reviewOrderId,
  setReviewOrderId,
  pendingOrderId,
  onTransition,
  onSubmitReview,
  reviewMutationPending,
  reviewMutationError,
  onClearFilters,
}: {
  rows: DashboardOrderRow[]
  allRowsCount: number
  mode: 'buying' | 'selling'
  confirmCancelOrderId: number | null
  setConfirmCancelOrderId: (id: number | null) => void
  reviewOrderId: number | null
  setReviewOrderId: (id: number | null) => void
  pendingOrderId: number | null
  onTransition: (orderId: number, action: 'cancel' | 'deliver' | 'complete') => void
  onSubmitReview: (orderId: number, rating: number, reviewText: string) => void
  reviewMutationPending: boolean
  reviewMutationError: string | null
  onClearFilters: () => void
}) {
  const columns = useMemo(
    () => [
      columnHelper.accessor('orderId', {
        header: 'Order',
        cell: (info) => (
          <span className="font-mono text-xs font-bold text-[#330066] tabular-nums">
            #{info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor('gigTitle', {
        header: 'Service',
        cell: (info) => (
          <div>
            <Link
              to="/gigs/$gigId"
              params={{ gigId: String(info.row.original.gigId) }}
              className="font-semibold text-[#14111D] hover:text-[#330066] hover:underline"
            >
              {info.getValue()}
            </Link>
            {info.row.original.transactionReference && (
              <div className="mt-0.5 font-mono text-xs text-[#65577B]">
                {info.row.original.transactionReference}
              </div>
            )}
          </div>
        ),
      }),
      columnHelper.accessor('counterpartyName', {
        header: mode === 'buying' ? 'Seller' : 'Buyer',
        cell: (info) => (
          <span className="text-xs text-[#4B3D60]">
            {info.getValue()} · {info.row.original.counterpartyCampus}
          </span>
        ),
      }),
      columnHelper.accessor('status', {
        header: 'Stage',
        cell: (info) => {
          const st = info.getValue()
          return (
            <Badge
              variant="outline"
              className={`font-mono text-xs font-bold uppercase ${STATUS_BADGE_MAP[st]}`}
            >
              {st}
            </Badge>
          )
        },
      }),
      columnHelper.accessor('price', {
        header: 'Amount',
        cell: (info) => (
          <span className="font-mono font-bold text-[#14111D] tabular-nums">
            {formatRm(info.getValue())}
          </span>
        ),
      }),
      columnHelper.display({
        id: 'actions',
        header: 'Action',
        cell: (info) => (
          <OrderActionCell
            order={info.row.original}
            mode={mode}
            confirmCancelOrderId={confirmCancelOrderId}
            setConfirmCancelOrderId={setConfirmCancelOrderId}
            reviewOrderId={reviewOrderId}
            setReviewOrderId={setReviewOrderId}
            pendingOrderId={pendingOrderId}
            onTransition={onTransition}
          />
        ),
      }),
    ],
    [
      mode,
      confirmCancelOrderId,
      setConfirmCancelOrderId,
      reviewOrderId,
      setReviewOrderId,
      pendingOrderId,
      onTransition,
    ],
  )

  const table = useReactTable({
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
  })

  if (rows.length === 0) {
    if (allRowsCount > 0) {
      return (
        <Card className="border border-dashed border-[#DCD3EC] p-8 text-center ring-0">
          <p className="text-sm font-semibold text-[#14111D]">
            No orders match your current search or stage filter.
          </p>
          <div className="mt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClearFilters}
              className="rounded-full border-[#330066] px-4 text-xs font-bold text-[#330066] hover:bg-[#F2EFF7] hover:text-[#330066]"
            >
              Clear Filters
            </Button>
          </div>
        </Card>
      )
    }

    return (
      <Card className="border border-dashed border-[#DCD3EC] p-8 text-center ring-0">
        <p className="text-sm font-semibold text-[#14111D]">
          {mode === 'buying'
            ? 'You have not hired a student yet.'
            : 'No incoming student orders yet.'}
        </p>
        <p className="mt-1 text-xs text-[#4B3D60]">
          {mode === 'buying'
            ? 'Browse verified listings across your campus or all 34 UiTM branches.'
            : 'Publish or share a student gig flyer so peers can hire you.'}
        </p>
        <div className="mt-3">
          {mode === 'buying' ? (
            <Button asChild className="h-9 rounded-full px-5 text-xs font-bold">
              <Link
                to="/marketplace"
                search={{ search: '', campus: undefined, tag: '', page: 1 }}
              >
                Browse Marketplace
              </Link>
            </Button>
          ) : (
            <Button asChild className="h-9 rounded-full px-5 text-xs font-bold">
              <Link to="/gigs/new">
                <Plus className="h-3.5 w-3.5" />
                Post Your First Gig
              </Link>
            </Button>
          )}
        </div>
      </Card>
    )
  }

  return (
    <>
      {/* Desktop Table */}
      <Card className="hidden overflow-hidden border border-[#DCD3EC] py-0 ring-0 md:block">
        <Table className="text-left text-sm">
          <TableHeader className="border-b border-[#DCD3EC] bg-[#FAF9FC]">
            {table.getHeaderGroups().map((hg) => (
              <TableRow key={hg.id} className="hover:bg-transparent">
                {hg.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    className="h-auto px-4 py-3 text-xs font-bold uppercase tracking-wider text-[#330066]"
                  >
                    {flexRender(
                      header.column.columnDef.header,
                      header.getContext(),
                    )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody className="divide-y divide-[#E5DFEF]">
            {table.getRowModel().rows.map((row) => {
              const order = row.original
              const showReviewComposer =
                mode === 'buying' && reviewOrderId === order.orderId
              return (
                <Fragment key={row.id}>
                  <TableRow className="border-b-0 hover:bg-[#FAF9FC]">
                    {row.getVisibleCells().map((cell) => (
                      <TableCell
                        key={cell.id}
                        className="px-4 py-3.5 align-middle whitespace-normal"
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                  {showReviewComposer && (
                    <TableRow className="border-b-0 hover:bg-transparent">
                      <TableCell
                        colSpan={6}
                        className="bg-white px-4 pb-4 whitespace-normal"
                      >
                        <InlineReviewComposer
                          order={order}
                          isPending={reviewMutationPending}
                          error={reviewMutationError}
                          onSubmit={(rating, text) =>
                            onSubmitReview(order.orderId, rating, text)
                          }
                          onCancel={() => setReviewOrderId(null)}
                        />
                      </TableCell>
                    </TableRow>
                  )}
                </Fragment>
              )
            })}
          </TableBody>
        </Table>
      </Card>

      {/* Mobile Stacked Cards */}
      <div className="space-y-3 md:hidden">
        {rows.map((order) => (
          <Card
            key={order.orderId}
            className="gap-0 border border-[#DCD3EC] p-4 ring-0"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="font-mono text-xs font-bold text-[#330066] tabular-nums">
                #{order.orderId}
              </span>
              <Badge
                variant="outline"
                className={`font-mono text-xs font-bold uppercase ${STATUS_BADGE_MAP[order.status]}`}
              >
                {order.status}
              </Badge>
            </div>

            <Link
              to="/gigs/$gigId"
              params={{ gigId: String(order.gigId) }}
              className="mt-2 block text-base font-bold text-[#14111D] hover:text-[#330066]"
            >
              {order.gigTitle}
            </Link>

            <p className="mt-1 text-xs text-[#4B3D60]">
              {mode === 'buying' ? 'Seller' : 'Buyer'}: {order.counterpartyName}{' '}
              · {order.counterpartyCampus}
            </p>

            {order.transactionReference && (
              <p className="mt-1 font-mono text-xs text-[#65577B]">
                Ref: {order.transactionReference}
              </p>
            )}

            <Separator className="my-3 bg-[#E5DFEF]" />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono text-base font-bold text-[#330066] tabular-nums">
                {formatRm(order.price)}
              </span>
              <OrderActionCell
                order={order}
                mode={mode}
                confirmCancelOrderId={confirmCancelOrderId}
                setConfirmCancelOrderId={setConfirmCancelOrderId}
                reviewOrderId={reviewOrderId}
                setReviewOrderId={setReviewOrderId}
                pendingOrderId={pendingOrderId}
                onTransition={onTransition}
              />
            </div>

            {mode === 'buying' && reviewOrderId === order.orderId && (
              <div className="mt-3">
                <InlineReviewComposer
                  order={order}
                  isPending={reviewMutationPending}
                  error={reviewMutationError}
                  onSubmit={(rating, text) =>
                    onSubmitReview(order.orderId, rating, text)
                  }
                  onCancel={() => setReviewOrderId(null)}
                />
              </div>
            )}
          </Card>
        ))}
      </div>
    </>
  )
}

function DashboardPage() {
  const { currentUser } = Route.useRouteContext()
  const search = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const queryClient = useQueryClient()

  const { data } = useSuspenseQuery({
    queryKey: ['dashboard-data', currentUser?.userId ?? null],
    queryFn: () => getDashboardData(),
  })

  const mode = search.mode ?? 'buying'
  const queryText = search.search ?? ''
  const statusFilter = search.status ?? ''

  const [confirmCancelOrderId, setConfirmCancelOrderId] = useState<
    number | null
  >(null)
  const [reviewOrderId, setReviewOrderId] = useState<number | null>(null)
  const [statusFeedback, setStatusFeedback] = useState<{
    tone: 'success' | 'error'
    text: string
  } | null>(null)

  const transitionMutation = useMutation({
    mutationFn: (vars: {
      orderId: number
      action: 'cancel' | 'deliver' | 'complete'
    }) => transitionOrderStatus({ data: vars }),
    onSuccess: (res, vars) => {
      setConfirmCancelOrderId(null)
      if (!res.ok) {
        setStatusFeedback({ tone: 'error', text: res.error })
        return
      }
      const label =
        vars.action === 'deliver'
          ? 'marked as delivered'
          : vars.action === 'complete'
            ? 'confirmed complete'
            : 'cancelled'
      setStatusFeedback({
        tone: 'success',
        text: `Order #${vars.orderId} ${label}.`,
      })
      void queryClient.invalidateQueries({ queryKey: ['dashboard-data'] })
    },
  })

  const reviewMutation = useMutation({
    mutationFn: (vars: {
      orderId: number
      rating: number
      reviewText: string
    }) => submitOrderReview({ data: vars }),
    onSuccess: (res) => {
      if (!res.ok) return
      setReviewOrderId(null)
      setStatusFeedback({
        tone: 'success',
        text: 'Thank you! Your verified student review is now live on the listing.',
      })
      void queryClient.invalidateQueries({ queryKey: ['dashboard-data'] })
      void queryClient.invalidateQueries({ queryKey: ['gig', res.gigId] })
      void queryClient.invalidateQueries({ queryKey: ['recent-reviews'] })
    },
  })

  const toggleGigMutation = useMutation({
    mutationFn: (vars: { gigId: number; status: 'active' | 'inactive' }) =>
      toggleGigStatus({ data: vars }),
    onSuccess: (res) => {
      if (!res.ok) {
        setStatusFeedback({ tone: 'error', text: res.error })
        return
      }
      const note =
        res.status === 'inactive' && res.activeOrderCount > 0
          ? ` (${res.activeOrderCount} active ${res.activeOrderCount === 1 ? 'order continues' : 'orders continue'} unaffected)`
          : ''
      setStatusFeedback({
        tone: 'success',
        text:
          res.status === 'active'
            ? 'Listing reactivated and visible in the marketplace.'
            : `Listing paused and hidden from new hires${note}.`,
      })
      void queryClient.invalidateQueries({ queryKey: ['dashboard-data'] })
      void queryClient.invalidateQueries({ queryKey: ['gigs'] })
      void queryClient.invalidateQueries({ queryKey: ['featured-gigs'] })
    },
  })

  if (!currentUser || !data.authenticated) {
    return (
      <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
        <Navbar currentUser={currentUser} />
        <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-16">
          <Card className="gap-0 border border-[#DCD3EC] p-8 ring-0">
            <h1 className="font-display text-2xl font-bold text-[#330066]">
              Student Workspace
            </h1>
            <p className="mt-2 text-sm text-[#4B3D60]">
              Sign in with your verified{' '}
              <span className="font-mono">@student.uitm.edu.my</span> account to
              manage buying orders, fulfill client work, and publish gigs.
            </p>
            <div className="mt-6 flex gap-3">
              <Button asChild className="h-10 rounded-full px-5 text-sm font-bold">
                <Link to="/login">Sign In</Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-10 rounded-full border-[#330066] px-5 text-sm font-bold text-[#330066] hover:bg-[#F2EFF7] hover:text-[#330066]"
              >
                <Link to="/register">Register Student ID</Link>
              </Button>
            </div>
          </Card>
        </main>
        <Footer />
      </div>
    )
  }

  const allModeOrders =
    mode === 'buying' ? data.buyingOrders : data.sellingOrders

  const filteredOrders = allModeOrders.filter((order) => {
    if (statusFilter && order.status !== statusFilter) return false
    const q = queryText.trim().toLowerCase()
    if (!q) return true
    return (
      order.gigTitle.toLowerCase().includes(q) ||
      order.counterpartyName.toLowerCase().includes(q) ||
      `#${order.orderId}`.includes(q) ||
      (order.transactionReference?.toLowerCase().includes(q) ?? false)
    )
  })

  function setSearchState(next: {
    mode?: 'buying' | 'selling'
    search?: string
    status?: '' | DashboardOrderRow['status']
  }) {
    setConfirmCancelOrderId(null)
    setReviewOrderId(null)
    void navigate({
      search: (prev) => ({
        mode: next.mode ?? prev.mode,
        search: next.search !== undefined ? next.search : prev.search,
        status: next.status !== undefined ? next.status : prev.status,
      }),
    })
  }

  return (
    <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
      <Navbar currentUser={currentUser} />
      <main className="mx-auto w-full max-w-[1344px] flex-1 px-4 py-8 sm:px-6 lg:px-10">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E2DAEE] pb-6 md:flex-row md:items-end">
          <div>
            <h1 className="font-display text-3xl font-bold text-[#330066]">
              {data.user.name} · Workspace
            </h1>
            <p className="mt-1 font-mono text-xs text-[#4B3D60]">
              ID {data.user.studentId} · {shortCampusName(data.user.campus)} ·{' '}
              {data.sellingStats.activeListings} active listings
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Tabs
              value={mode}
              onValueChange={(val) =>
                setSearchState({
                  mode: val as 'buying' | 'selling',
                  status: '',
                })
              }
            >
              <TabsList
                aria-label="Workspace mode"
                className="h-auto rounded-lg border border-[#330066] bg-white p-1"
              >
                <TabsTrigger
                  value="buying"
                  className="rounded-md px-4 py-2 text-xs font-bold text-[#330066] hover:bg-[#F2EFF7] data-active:bg-[#330066] data-active:text-white"
                >
                  Buying ({data.buyingOrders.length})
                </TabsTrigger>
                <TabsTrigger
                  value="selling"
                  className="rounded-md px-4 py-2 text-xs font-bold text-[#330066] hover:bg-[#F2EFF7] data-active:bg-[#330066] data-active:text-white"
                >
                  Selling ({data.sellingOrders.length})
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <Button asChild className="h-9 rounded-full px-4 text-xs font-bold">
              <Link to="/gigs/new">
                <Plus className="h-3.5 w-3.5" />
                Post a Gig
              </Link>
            </Button>
          </div>
        </div>

        {/* KPI Strip */}
        <section
          aria-label="Workspace summary"
          className="mt-6 grid gap-4 sm:grid-cols-3"
        >
          {mode === 'buying' ? (
            <>
              <Card className="gap-0 border border-[#DCD3EC] p-5 ring-0">
                <span className="text-xs font-semibold text-[#4B3D60]">
                  Total Spent
                </span>
                <div className="mt-1.5 font-mono text-2xl font-bold text-[#330066] tabular-nums">
                  {formatRm(data.buyingStats.totalSpent)}
                </div>
              </Card>
              <Card className="gap-0 border border-[#DCD3EC] p-5 ring-0">
                <span className="text-xs font-semibold text-[#4B3D60]">
                  Active Purchases
                </span>
                <div className="mt-1.5 font-mono text-2xl font-bold text-[#14111D] tabular-nums">
                  {data.buyingStats.activeOrders}
                </div>
              </Card>
              <Card className="gap-0 border border-[#DCD3EC] p-5 ring-0">
                <span className="text-xs font-semibold text-[#4B3D60]">
                  Completed Purchases
                </span>
                <div className="mt-1.5 font-mono text-2xl font-bold text-[#0B5E48] tabular-nums">
                  {data.buyingStats.completedOrders}
                </div>
              </Card>
            </>
          ) : (
            <>
              <Card className="gap-0 border border-[#DCD3EC] p-5 ring-0">
                <span className="text-xs font-semibold text-[#4B3D60]">
                  Earned (Completed)
                </span>
                <div className="mt-1.5 font-mono text-2xl font-bold text-[#0B5E48] tabular-nums">
                  {formatRm(data.sellingStats.totalEarned)}
                </div>
                {data.sellingStats.pendingClearance > 0 && (
                  <p className="mt-1 font-mono text-xs text-[#4B3D60] tabular-nums">
                    + {formatRm(data.sellingStats.pendingClearance)} pending clearance
                  </p>
                )}
              </Card>
              <Card className="gap-0 border border-[#DCD3EC] p-5 ring-0">
                <span className="text-xs font-semibold text-[#4B3D60]">
                  Orders to Fulfill
                </span>
                <div className="mt-1.5 font-mono text-2xl font-bold text-[#330066] tabular-nums">
                  {data.sellingStats.ordersToFulfill}
                </div>
              </Card>
              <Card className="gap-0 border border-[#DCD3EC] p-5 ring-0">
                <span className="text-xs font-semibold text-[#4B3D60]">
                  Active Listings
                </span>
                <div className="mt-1.5 font-mono text-2xl font-bold text-[#14111D] tabular-nums">
                  {data.sellingStats.activeListings}
                </div>
              </Card>
            </>
          )}
        </section>

        {mode === 'selling' && (
          <SellerAnalyticsCharts analytics={data.sellerAnalytics} />
        )}

        {statusFeedback && (
          <Alert
            role="status"
            className={`mt-5 rounded-xl px-4 py-3 ${
              statusFeedback.tone === 'success'
                ? 'border-[#0F7B5F]/35 bg-[#F1F8F5] text-[#0B5E48]'
                : 'border-rose-300 bg-rose-50 text-rose-800'
            }`}
          >
            <AlertDescription
              className={`text-xs font-semibold ${
                statusFeedback.tone === 'success'
                  ? 'text-[#0B5E48]'
                  : 'text-rose-800'
              }`}
            >
              {statusFeedback.text}
            </AlertDescription>
            <AlertAction>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Dismiss message"
                onClick={() => setStatusFeedback(null)}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </AlertAction>
          </Alert>
        )}

        {/* Filter Bar */}
        <section className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2DAEE] bg-white p-3">
          <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#65577B]"
            />
            <Input
              type="search"
              aria-label="Filter orders by service, peer, or reference"
              value={queryText}
              onChange={(e) => setSearchState({ search: e.target.value })}
              placeholder="Search #order, gig title, peer, or STEP-TXN..."
              className="h-10 border-[#E2DAEE] bg-[#FAF9FC] pr-3 pl-9 text-xs text-[#14111D] placeholder:text-[#65577B] focus-visible:bg-white"
            />
          </div>

          <div
            role="group"
            aria-label="Order stage filter"
            className="flex flex-wrap items-center gap-1.5"
          >
            {STATUS_FILTERS.map((f) => {
              const active = statusFilter === f.value
              const count =
                f.value === ''
                  ? allModeOrders.length
                  : allModeOrders.filter((o) => o.status === f.value).length
              return (
                <button
                  key={f.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSearchState({ status: f.value })}
                  className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-[#330066] bg-[#330066] text-white'
                      : 'border-[#E2DAEE] bg-white text-[#4B3D60] hover:border-[#330066] hover:text-[#330066]'
                  }`}
                >
                  {f.label}{' '}
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      active ? 'text-[#FFD700]' : 'text-[#65577B]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        {/* Orders Table */}
        <section className="mt-5">
          <OrdersSection
            rows={filteredOrders}
            allRowsCount={allModeOrders.length}
            mode={mode}
            confirmCancelOrderId={confirmCancelOrderId}
            setConfirmCancelOrderId={setConfirmCancelOrderId}
            reviewOrderId={reviewOrderId}
            setReviewOrderId={setReviewOrderId}
            pendingOrderId={
              transitionMutation.isPending
                ? (transitionMutation.variables?.orderId ?? null)
                : null
            }
            onTransition={(orderId, action) =>
              transitionMutation.mutate({ orderId, action })
            }
            onSubmitReview={(orderId, rating, reviewText) =>
              reviewMutation.mutate({ orderId, rating, reviewText })
            }
            reviewMutationPending={reviewMutation.isPending}
            reviewMutationError={
              reviewMutation.data && !reviewMutation.data.ok
                ? reviewMutation.data.error
                : null
            }
            onClearFilters={() => setSearchState({ search: '', status: '' })}
          />
        </section>

        {/* Selling Mode: Your Pinned Gigs */}
        {mode === 'selling' && (
          <section className="mt-10 border-t border-[#E2DAEE] pt-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-2xl font-bold text-[#330066]">
                Your Pinned Gigs ({data.myGigs.length})
              </h2>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="rounded-full border-[#330066] bg-white px-4 text-xs font-bold text-[#330066] hover:bg-[#F2EFF7] hover:text-[#330066]"
              >
                <Link to="/gigs/new">
                  <Plus className="h-3.5 w-3.5" />
                  New Gig
                </Link>
              </Button>
            </div>

            {data.myGigs.length === 0 ? (
              <Card className="mt-4 gap-0 border border-dashed border-[#DCD3EC] p-8 text-center ring-0">
                <p className="text-sm font-semibold text-[#14111D]">
                  You have not posted any student listings yet.
                </p>
                <p className="mt-1 text-xs text-[#4B3D60]">
                  Create a clear flyer with a fixed RM price to appear on your
                  campus pinboard.
                </p>
                <div className="mt-4">
                  <Button asChild className="h-9 rounded-full px-5 text-xs font-bold">
                    <Link to="/gigs/new">
                      <Plus className="h-3.5 w-3.5" />
                      Post a Gig
                    </Link>
                  </Button>
                </div>
              </Card>
            ) : (
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.myGigs.map((g: DashboardGigRow) => {
                  const isActive = g.status === 'active'
                  const togglingThis =
                    toggleGigMutation.isPending &&
                    toggleGigMutation.variables?.gigId === g.gigId
                  return (
                    <Card
                      key={g.gigId}
                      className="flex flex-col justify-between gap-0 border border-[#DCD3EC] p-5 ring-0"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold uppercase text-[#4B3D60]">
                            {g.category}
                          </span>
                          <Badge
                            variant="outline"
                            className={`font-mono text-[10px] font-bold uppercase ${
                              isActive
                                ? 'border-[#0F7B5F]/35 bg-[#F1F8F5] text-[#0B5E48]'
                                : 'border-[#DCD3EC] bg-[#FAF9FC] text-[#65577B]'
                            }`}
                          >
                            {isActive ? 'Active' : 'Paused'}
                          </Badge>
                        </div>

                        <h3 className="font-display mt-2 text-lg font-bold text-[#14111D]">
                          {g.title}
                        </h3>

                        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#4B3D60]">
                          <span className="font-mono text-base font-bold text-[#330066] tabular-nums">
                            {formatRm(g.price)}
                          </span>
                          {g.reviewCount > 0 && (
                            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                              <Star className="h-3.5 w-3.5 fill-[#D99B00] text-[#D99B00]" />
                              {g.avgRating.toFixed(1)} ({g.reviewCount})
                            </span>
                          )}
                          {g.activeOrderCount > 0 && (
                            <span className="font-mono text-xs text-[#8A6D00] tabular-nums">
                              {g.activeOrderCount} active{' '}
                              {g.activeOrderCount === 1 ? 'order' : 'orders'}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#E5DFEF] pt-3">
                        <Button
                          asChild
                          size="xs"
                          className="h-7 rounded-full px-3.5 text-xs font-bold"
                        >
                          <Link
                            to="/gigs/$gigId/edit"
                            params={{ gigId: String(g.gigId) }}
                          >
                            <Pencil className="h-3 w-3" />
                            Edit
                          </Link>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          disabled={togglingThis}
                          onClick={() =>
                            toggleGigMutation.mutate({
                              gigId: g.gigId,
                              status: isActive ? 'inactive' : 'active',
                            })
                          }
                          className="h-7 rounded-full border-[#DCD3EC] bg-white px-3.5 text-xs font-semibold text-[#1B112B] hover:border-[#330066]"
                        >
                          {togglingThis ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : isActive ? (
                            <PauseCircle className="h-3.5 w-3.5 text-[#8A6D00]" />
                          ) : (
                            <PlayCircle className="h-3.5 w-3.5 text-[#0B5E48]" />
                          )}
                          {isActive ? 'Pause' : 'Activate'}
                        </Button>
                        <Button
                          asChild
                          variant="link"
                          size="xs"
                          className="ml-auto h-auto px-1 text-xs font-semibold text-[#330066]"
                        >
                          <Link
                            to="/gigs/$gigId"
                            params={{ gigId: String(g.gigId) }}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </Link>
                        </Button>
                      </div>
                    </Card>
                  )
                })}
              </div>
            )}
          </section>
        )}
      </main>
      <Footer />
    </div>
  )
}
