import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import {
  Ban,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Flag,
  Gavel,
  Loader2,
  MessageSquareText,
  Search,
  ShieldCheck,
  ShieldOff,
  UserCheck,
  Users,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { z } from 'zod'
import { Alert, AlertAction, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  type AdminConfirmAction,
  AdminModerationDialog,
} from '../components/AdminModerationDialogs'
import { Footer } from '../components/Footer'
import { Navbar } from '../components/Navbar'
import { REPORT_REASON_LABELS } from '../components/ReportUserDialog'
import { formatRm } from '../lib/uitm'
import {
  type AppealStatus,
  getAdminDashboardData,
  type OrderStatus,
  overrideAdminOrderStatus,
  type ReportStatus,
  resolveAdminAppeal,
  resolveAdminReport,
  updateAdminUser,
  type UserRole,
} from '../server/admin'

const ADMIN_TABS = ['reports', 'appeals', 'orders', 'users', 'feedback'] as const
type AdminTab = (typeof ADMIN_TABS)[number]

const adminSearchSchema = z.object({
  tab: z.enum(ADMIN_TABS).optional().catch(undefined),
})

export const Route = createFileRoute('/admin')({
  validateSearch: (search) => adminSearchSchema.parse(search),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData({
      queryKey: ['admin-dashboard-data', context.currentUser?.userId ?? null],
      queryFn: () => getAdminDashboardData(),
    })
  },
  component: AdminModerationPage,
})

const ORDER_STATUSES: ReadonlyArray<OrderStatus> = [
  'pending',
  'paid',
  'delivered',
  'complete',
  'cancelled',
]

const ORDER_BADGE_MAP: Record<OrderStatus, string> = {
  pending: 'border-[#B89200]/40 bg-[#FFFBE8] text-[#8A6D00]',
  paid: 'border-[#330066]/30 bg-[#F2EFF7] text-[#330066]',
  delivered: 'border-[#4F1A85]/35 bg-[#F4F1FA] text-[#4F1A85]',
  complete: 'border-[#0F7B5F]/35 bg-[#F1F8F5] text-[#0B5E48]',
  cancelled: 'border-[#DCD3EC] bg-[#FAF9FC] text-[#65577B]',
}

const REPORT_BADGE_MAP: Record<ReportStatus, string> = {
  pending: 'border-rose-300 bg-rose-50 text-rose-800',
  reviewed: 'border-[#330066]/30 bg-[#F2EFF7] text-[#330066]',
  dismissed: 'border-[#DCD3EC] bg-[#FAF9FC] text-[#65577B]',
  banned: 'border-rose-400 bg-rose-100 text-rose-900',
}

const APPEAL_BADGE_MAP: Record<AppealStatus, string> = {
  pending: 'border-[#B89200]/40 bg-[#FFFBE8] text-[#8A6D00]',
  approved: 'border-[#0F7B5F]/35 bg-[#F1F8F5] text-[#0B5E48]',
  rejected: 'border-rose-300 bg-rose-50 text-rose-800',
}

const ROLE_BADGE_MAP: Record<UserRole, string> = {
  student: 'border-[#DCD3EC] bg-[#FAF9FC] text-[#330066]',
  admin: 'border-[#330066] bg-[#330066] text-white',
  banned: 'border-rose-300 bg-rose-50 text-rose-800',
}

function formatShortDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('en-MY', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function AdminModerationPage() {
  const { currentUser } = Route.useRouteContext()
  const search = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const queryClient = useQueryClient()

  const { data: res } = useSuspenseQuery({
    queryKey: ['admin-dashboard-data', currentUser?.userId ?? null],
    queryFn: () => getAdminDashboardData(),
  })

  const activeTab: AdminTab = search.tab ?? 'reports'

  const [feedbackBanner, setFeedbackBanner] = useState<{
    tone: 'success' | 'error'
    text: string
  } | null>(null)
  const [confirmAction, setConfirmAction] = useState<AdminConfirmAction | null>(
    null,
  )

  // Reports filters & inline notes
  const [reportSearch, setReportSearch] = useState('')
  const [reportStatusFilter, setReportStatusFilter] = useState<'all' | ReportStatus>('all')
  const [reportNotes, setReportNotes] = useState<Record<number, string>>({})

  // Appeals filters & inline notes
  const [appealSearch, setAppealSearch] = useState('')
  const [appealStatusFilter, setAppealStatusFilter] = useState<'all' | AppealStatus>('all')
  const [appealNotes, setAppealNotes] = useState<Record<number, string>>({})

  // Orders filters & pending status selections
  const [orderSearch, setOrderSearch] = useState('')
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all')
  const [orderStatusDrafts, setOrderStatusDrafts] = useState<
    Record<number, OrderStatus>
  >({})

  // Users filters
  const [userSearch, setUserSearch] = useState('')
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | UserRole>('all')

  // Feedback filters
  const [feedbackSearch, setFeedbackSearch] = useState('')
  const [feedbackNatureFilter, setFeedbackNatureFilter] = useState<string>('all')

  function setTab(nextTab: AdminTab) {
    void navigate({
      search: { tab: nextTab === 'reports' ? undefined : nextTab },
      replace: true,
    })
  }

  const refreshAdminData = () =>
    queryClient.invalidateQueries({ queryKey: ['admin-dashboard-data'] })

  const reportMutation = useMutation({
    mutationFn: (vars: {
      reportId: number
      action: 'reviewed' | 'dismissed' | 'banned'
      adminNote?: string
    }) => resolveAdminReport({ data: vars }),
    onSuccess: async (result, vars) => {
      setConfirmAction(null)
      if (!result.ok) {
        setFeedbackBanner({ tone: 'error', text: result.error })
        return
      }
      const message =
        vars.action === 'banned'
          ? `Report #${vars.reportId} resolved: reported student suspended and active gigs deactivated.`
          : vars.action === 'dismissed'
            ? `Report #${vars.reportId} dismissed.`
            : `Report #${vars.reportId} marked as reviewed.`
      setFeedbackBanner({ tone: 'success', text: message })
      await refreshAdminData()
    },
  })

  const appealMutation = useMutation({
    mutationFn: (vars: {
      appealId: number
      action: 'approve' | 'reject'
      adminNote?: string
    }) => resolveAdminAppeal({ data: vars }),
    onSuccess: async (result, vars) => {
      setConfirmAction(null)
      if (!result.ok) {
        setFeedbackBanner({ tone: 'error', text: result.error })
        return
      }
      setFeedbackBanner({
        tone: 'success',
        text:
          vars.action === 'approve'
            ? `Appeal #${vars.appealId} approved and student reinstated.`
            : `Appeal #${vars.appealId} rejected permanently.`,
      })
      await refreshAdminData()
    },
  })

  const orderMutation = useMutation({
    mutationFn: (vars: { orderId: number; status: OrderStatus }) =>
      overrideAdminOrderStatus({ data: vars }),
    onSuccess: async (result, vars) => {
      setConfirmAction(null)
      if (!result.ok) {
        setFeedbackBanner({ tone: 'error', text: result.error })
        return
      }
      setFeedbackBanner({
        tone: 'success',
        text: `Order #${vars.orderId} status updated to ${vars.status}.`,
      })
      await refreshAdminData()
    },
  })

  const userMutation = useMutation({
    mutationFn: (vars: {
      targetUserId: number
      action: 'verify' | 'unverify' | 'ban' | 'unban'
    }) => updateAdminUser({ data: vars }),
    onSuccess: async (result, vars) => {
      setConfirmAction(null)
      if (!result.ok) {
        setFeedbackBanner({ tone: 'error', text: result.error })
        return
      }
      const labels: Record<typeof vars.action, string> = {
        verify: 'verified',
        unverify: 'unverified',
        ban: 'suspended and active gigs deactivated',
        unban: 'reinstated as student',
      }
      setFeedbackBanner({
        tone: 'success',
        text: `User #${vars.targetUserId} ${labels[vars.action]}.`,
      })
      await refreshAdminData()
    },
  })

  const isDialogPending =
    reportMutation.isPending ||
    appealMutation.isPending ||
    orderMutation.isPending ||
    userMutation.isPending

  function handleDialogConfirm(note: string) {
    if (!confirmAction) return
    if (confirmAction.kind === 'ban_report') {
      reportMutation.mutate({
        reportId: confirmAction.reportId,
        action: 'banned',
        adminNote: note,
      })
      return
    }
    if (confirmAction.kind === 'reject_appeal') {
      appealMutation.mutate({
        appealId: confirmAction.appealId,
        action: 'reject',
        adminNote: note,
      })
      return
    }
    if (confirmAction.kind === 'override_order') {
      orderMutation.mutate({
        orderId: confirmAction.orderId,
        status: confirmAction.nextStatus,
      })
      return
    }
    userMutation.mutate({
      targetUserId: confirmAction.userId,
      action: 'ban',
    })
  }

  const dashboardData = res.status === 'ok' ? res.data : null

  const filteredReports = useMemo(() => {
    if (!dashboardData) return []
    const q = reportSearch.trim().toLowerCase()
    return dashboardData.reports.filter((r) => {
      if (reportStatusFilter !== 'all' && r.status !== reportStatusFilter) {
        return false
      }
      if (!q) return true
      const reasonText = REPORT_REASON_LABELS[r.reason].toLowerCase()
      return (
        r.reportedName.toLowerCase().includes(q) ||
        r.reportedEmail.toLowerCase().includes(q) ||
        r.reporterName.toLowerCase().includes(q) ||
        reasonText.includes(q) ||
        (r.details ?? '').toLowerCase().includes(q) ||
        String(r.reportId) === q
      )
    })
  }, [dashboardData, reportSearch, reportStatusFilter])

  const filteredAppeals = useMemo(() => {
    if (!dashboardData) return []
    const q = appealSearch.trim().toLowerCase()
    return dashboardData.appeals.filter((a) => {
      if (appealStatusFilter !== 'all' && a.status !== appealStatusFilter) {
        return false
      }
      if (!q) return true
      return (
        a.userName.toLowerCase().includes(q) ||
        a.userEmail.toLowerCase().includes(q) ||
        a.studentId.toLowerCase().includes(q) ||
        a.content.toLowerCase().includes(q) ||
        String(a.appealId) === q
      )
    })
  }, [dashboardData, appealSearch, appealStatusFilter])

  const filteredOrders = useMemo(() => {
    if (!dashboardData) return []
    const q = orderSearch.trim().toLowerCase()
    return dashboardData.orders.filter((o) => {
      if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) {
        return false
      }
      if (!q) return true
      return (
        String(o.orderId) === q ||
        o.gigTitle.toLowerCase().includes(q) ||
        o.buyerName.toLowerCase().includes(q) ||
        o.sellerName.toLowerCase().includes(q) ||
        (o.transactionReference ?? '').toLowerCase().includes(q)
      )
    })
  }, [dashboardData, orderSearch, orderStatusFilter])

  const filteredUsers = useMemo(() => {
    if (!dashboardData) return []
    const q = userSearch.trim().toLowerCase()
    return dashboardData.users.filter((u) => {
      if (userRoleFilter !== 'all' && u.role !== userRoleFilter) {
        return false
      }
      if (!q) return true
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.studentId.toLowerCase().includes(q) ||
        u.campus.toLowerCase().includes(q)
      )
    })
  }, [dashboardData, userSearch, userRoleFilter])

  const filteredFeedbacks = useMemo(() => {
    if (!dashboardData) return []
    const q = feedbackSearch.trim().toLowerCase()
    return dashboardData.feedbacks.filter((f) => {
      if (
        feedbackNatureFilter !== 'all' &&
        (f.nature ?? '') !== feedbackNatureFilter
      ) {
        return false
      }
      if (!q) return true
      return (
        (f.name ?? '').toLowerCase().includes(q) ||
        (f.email ?? '').toLowerCase().includes(q) ||
        (f.campus ?? '').toLowerCase().includes(q) ||
        (f.message ?? '').toLowerCase().includes(q)
      )
    })
  }, [dashboardData, feedbackSearch, feedbackNatureFilter])

  if (!currentUser || res.status === 'unauthenticated') {
    return (
      <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
        <Navbar currentUser={currentUser} />
        <main className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-14">
          <section className="w-full rounded-xl border border-[#DCD3EC] bg-white p-8 text-center shadow-[0_12px_26px_-10px_rgba(27,17,43,0.1)]">
            <h1 className="font-display text-2xl font-bold text-[#330066]">
              Administrator Sign-In Required
            </h1>
            <p className="mt-2 text-sm text-[#4B3D60]">
              Sign in with a verified UiTM STEP administrator account to
              access moderation queues.
            </p>
            <div className="mt-6">
              <Button asChild className="rounded-full px-6 font-bold">
                <Link to="/login">Sign In</Link>
              </Button>
            </div>
          </section>
        </main>
        <Footer />
      </div>
    )
  }

  if (currentUser.role !== 'admin' || res.status === 'forbidden') {
    return (
      <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
        <Navbar currentUser={currentUser} />
        <main className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-14">
          <section className="w-full rounded-xl border border-[#DCD3EC] bg-white p-8 text-center shadow-[0_12px_26px_-10px_rgba(27,17,43,0.1)]">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-[#BE123C]">
              <ShieldOff className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="mt-4 font-display text-2xl font-bold text-[#14111D]">
              Administrator Access Only
            </h1>
            <p className="mt-2 text-sm text-[#4B3D60]">
              Your account is a standard student profile and does not have
              moderation permissions.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button asChild className="rounded-full px-5 font-bold">
                <Link
                  to="/dashboard"
                  search={{
                    mode: undefined,
                    search: undefined,
                    status: undefined,
                  }}
                >
                  Go to Dashboard
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="rounded-full border-[#DCD3EC] px-5 font-semibold text-[#330066]"
              >
                <Link
                  to="/marketplace"
                  search={{ search: '', campus: undefined, tag: '', page: 1 }}
                >
                  Browse Marketplace
                </Link>
              </Button>
            </div>
          </section>
        </main>
        <Footer />
      </div>
    )
  }

  const { counts } = res.data
  const currentAdminId = res.currentAdminId

  return (
    <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
      <Navbar currentUser={currentUser} />

      <main className="mx-auto w-full max-w-[1344px] flex-1 px-4 py-8 sm:px-6 lg:px-10">
        {/* Page Heading & Operational Queue Strip */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#330066]">
              Admin Moderation
            </h1>
            <p className="mt-1 text-sm text-[#4B3D60]">
              Triage infraction reports, review one-time ban appeals, inspect
              order settlements, and manage verified student accounts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('reports')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-bold tabular-nums transition-colors ${
                counts.pendingReports > 0
                  ? 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100'
                  : 'border-[#DCD3EC] bg-white text-[#4B3D60] hover:bg-[#FAF9FC]'
              }`}
            >
              <Flag className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pending Reports:</span>
              <span className="font-mono">{counts.pendingReports}</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('appeals')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-bold tabular-nums transition-colors ${
                counts.pendingAppeals > 0
                  ? 'border-[#B89200]/45 bg-[#FFFBE8] text-[#8A6D00] hover:bg-[#FFF5CC]'
                  : 'border-[#DCD3EC] bg-white text-[#4B3D60] hover:bg-[#FAF9FC]'
              }`}
            >
              <Gavel className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pending Appeals:</span>
              <span className="font-mono">{counts.pendingAppeals}</span>
            </button>

            {ORDER_STATUSES.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setOrderStatusFilter(st)
                  setTab('orders')
                }}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-semibold capitalize tabular-nums transition-opacity hover:opacity-85 ${ORDER_BADGE_MAP[st]}`}
              >
                <span>{st}:</span>
                <span className="font-mono font-bold">
                  {counts.ordersByStatus[st]}
                </span>
              </button>
            ))}
          </div>
        </div>

        {feedbackBanner && (
          <Alert
            className={`mt-5 rounded-lg ${
              feedbackBanner.tone === 'success'
                ? 'border-[#0F7B5F]/35 bg-[#F1F8F5] text-[#0B5E48]'
                : 'border-rose-300 bg-rose-50 text-rose-800'
            }`}
          >
            <AlertDescription
              className={`text-xs font-semibold ${
                feedbackBanner.tone === 'success'
                  ? 'text-[#0B5E48]'
                  : 'text-rose-800'
              }`}
            >
              {feedbackBanner.text}
            </AlertDescription>
            <AlertAction>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => setFeedbackBanner(null)}
                aria-label="Dismiss message"
                className="h-6 w-6 p-0 text-current hover:bg-black/5"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </AlertAction>
          </Alert>
        )}

        <Tabs
          value={activeTab}
          onValueChange={(v) => setTab(v as AdminTab)}
          className="mt-6 gap-5"
        >
          <TabsList
            variant="line"
            className="w-full flex-wrap justify-start gap-1.5 rounded-none border-b border-[#DCD3EC] bg-transparent p-0 pb-2 group-data-horizontal/tabs:h-auto"
          >
            <TabsTrigger
              value="reports"
              className="flex-none rounded-md px-3.5 py-2 text-sm font-bold text-[#4B3D60] after:bottom-0 after:bg-[#330066] data-active:bg-[#F2EFF7] data-active:text-[#330066]"
            >
              <Flag className="h-4 w-4" aria-hidden="true" />
              <span>Reports</span>
              {counts.pendingReports > 0 && (
                <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1.5 font-mono text-xs font-bold text-white tabular-nums">
                  {counts.pendingReports}
                </span>
              )}
            </TabsTrigger>

            <TabsTrigger
              value="appeals"
              className="flex-none rounded-md px-3.5 py-2 text-sm font-bold text-[#4B3D60] after:bottom-0 after:bg-[#330066] data-active:bg-[#F2EFF7] data-active:text-[#330066]"
            >
              <Gavel className="h-4 w-4" aria-hidden="true" />
              <span>Appeals</span>
              {counts.pendingAppeals > 0 && (
                <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FFD700] px-1.5 font-mono text-xs font-extrabold text-[#330066] tabular-nums">
                  {counts.pendingAppeals}
                </span>
              )}
            </TabsTrigger>

            <TabsTrigger
              value="orders"
              className="flex-none rounded-md px-3.5 py-2 text-sm font-bold text-[#4B3D60] after:bottom-0 after:bg-[#330066] data-active:bg-[#F2EFF7] data-active:text-[#330066]"
            >
              <ClipboardList className="h-4 w-4" aria-hidden="true" />
              <span>Orders</span>
              <span className="font-mono text-xs text-[#65577B] tabular-nums">
                ({res.data.orders.length})
              </span>
            </TabsTrigger>

            <TabsTrigger
              value="users"
              className="flex-none rounded-md px-3.5 py-2 text-sm font-bold text-[#4B3D60] after:bottom-0 after:bg-[#330066] data-active:bg-[#F2EFF7] data-active:text-[#330066]"
            >
              <Users className="h-4 w-4" aria-hidden="true" />
              <span>Users</span>
              <span className="font-mono text-xs text-[#65577B] tabular-nums">
                ({counts.totalUsers})
              </span>
            </TabsTrigger>

            <TabsTrigger
              value="feedback"
              className="flex-none rounded-md px-3.5 py-2 text-sm font-bold text-[#4B3D60] after:bottom-0 after:bg-[#330066] data-active:bg-[#F2EFF7] data-active:text-[#330066]"
            >
              <MessageSquareText className="h-4 w-4" aria-hidden="true" />
              <span>Feedback</span>
              <span className="font-mono text-xs text-[#65577B] tabular-nums">
                ({counts.totalFeedback})
              </span>
            </TabsTrigger>
          </TabsList>

          {/* ==============================================================
              TAB 1: REPORTS QUEUE
             ============================================================== */}
          <TabsContent value="reports">
            <section className="overflow-hidden rounded-xl border border-[#DCD3EC] bg-white shadow-[0_8px_24px_-12px_rgba(27,17,43,0.08)]">
              <div className="flex flex-col gap-3 border-b border-[#E5DFEF] bg-[#FAF9FC] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#65577B]"
                    aria-hidden="true"
                  />
                  <Input
                    value={reportSearch}
                    onChange={(e) => setReportSearch(e.target.value)}
                    placeholder="Search reports by student, reason, details, or #ID..."
                    aria-label="Search reports"
                    className="h-9 bg-white pl-9 text-sm text-[#14111D]"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Select
                    value={reportStatusFilter}
                    onValueChange={(v) =>
                      setReportStatusFilter(v as 'all' | ReportStatus)
                    }
                  >
                    <SelectTrigger
                      aria-label="Filter report status"
                      className="h-9 w-[160px] bg-white text-xs font-semibold text-[#14111D]"
                    >
                      <SelectValue placeholder="All statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="reviewed">Reviewed</SelectItem>
                      <SelectItem value="dismissed">Dismissed</SelectItem>
                      <SelectItem value="banned">Banned</SelectItem>
                    </SelectContent>
                  </Select>
                  {(reportSearch || reportStatusFilter !== 'all') && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setReportSearch('')
                        setReportStatusFilter('all')
                      }}
                      className="h-9 border-[#DCD3EC] bg-white text-xs font-semibold text-[#4B3D60]"
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </div>

              {filteredReports.length === 0 ? (
                <div className="px-6 py-14 text-center">
                  <Flag
                    className="mx-auto h-9 w-9 text-[#C7B9DF]"
                    aria-hidden="true"
                  />
                  <p className="mt-3 text-sm font-semibold text-[#14111D]">
                    {res.data.reports.length === 0
                      ? 'No infraction reports submitted yet.'
                      : 'No reports match your current filters.'}
                  </p>
                  <p className="mt-1 text-xs text-[#65577B]">
                    Student reports submitted from chat or profiles appear here
                    for moderator triage.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#E5DFEF]">
                  {filteredReports.map((r) => {
                    const draftNote = reportNotes[r.reportId] ?? r.adminNote ?? ''
                    const cannotBan =
                      r.reportedRole === 'banned' ||
                      r.reportedRole === 'admin' ||
                      r.reportedId === currentAdminId

                    return (
                      <article
                        key={r.reportId}
                        className="px-4 py-5 transition-colors hover:bg-[#FAF9FC]/70 sm:px-6"
                      >
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                          <div className="min-w-0 flex-1 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-bold text-[#65577B] tabular-nums">
                                #{r.reportId}
                              </span>
                              <Badge
                                variant="outline"
                                className={`text-xs font-bold capitalize ${REPORT_BADGE_MAP[r.status]}`}
                              >
                                {r.status}
                              </Badge>
                              <span className="rounded-md border border-[#DCD3EC] bg-[#F8F6FC] px-2 py-0.5 text-xs font-semibold text-[#330066]">
                                {REPORT_REASON_LABELS[r.reason]}
                              </span>
                              <span className="font-mono text-xs text-[#65577B]">
                                {formatShortDate(r.createdAt)}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                              <div>
                                <span className="text-xs font-semibold text-[#65577B]">
                                  Reported:{' '}
                                </span>
                                {r.reportedRole !== 'banned' ? (
                                  <Link
                                    to="/profile/$userId"
                                    params={{ userId: String(r.reportedId) }}
                                    search={{ preview: undefined }}
                                    className="font-bold text-[#330066] underline-offset-4 hover:underline"
                                  >
                                    {r.reportedName}
                                  </Link>
                                ) : (
                                  <span className="font-bold text-[#14111D]">
                                    {r.reportedName}
                                  </span>
                                )}
                                <span className="ml-1.5 text-xs text-[#4B3D60]">
                                  ({r.reportedCampusShort})
                                </span>
                                {r.reportedRole === 'banned' && (
                                  <Badge
                                    variant="outline"
                                    className="ml-2 border-rose-300 bg-rose-50 text-xs font-bold text-rose-800"
                                  >
                                    Suspended
                                  </Badge>
                                )}
                              </div>

                              <div className="text-xs text-[#4B3D60]">
                                <span className="font-semibold text-[#65577B]">
                                  Reporter:{' '}
                                </span>
                                <span className="font-medium text-[#14111D]">
                                  {r.reporterName}
                                </span>{' '}
                                <span>({r.reporterCampusShort})</span>
                              </div>
                            </div>

                            {r.details && (
                              <p className="max-w-3xl rounded-md border border-[#E5DFEF] bg-[#FAF9FC] px-3 py-2 text-xs leading-relaxed text-[#14111D]">
                                {r.details}
                              </p>
                            )}

                            {r.adminNote && (
                              <p className="text-xs text-[#4B3D60]">
                                <span className="font-bold text-[#330066]">
                                  Saved note:
                                </span>{' '}
                                {r.adminNote}
                              </p>
                            )}
                          </div>

                          <div className="flex w-full shrink-0 flex-col gap-2 lg:w-[340px]">
                            <Input
                              value={draftNote}
                              maxLength={500}
                              onChange={(e) =>
                                setReportNotes((prev) => ({
                                  ...prev,
                                  [r.reportId]: e.target.value,
                                }))
                              }
                              placeholder="Optional moderator note..."
                              aria-label={`Moderator note for report ${r.reportId}`}
                              className="h-9 bg-[#FAF9FC] text-xs text-[#14111D]"
                            />
                            <div className="flex flex-wrap items-center gap-2">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={reportMutation.isPending}
                                onClick={() =>
                                  reportMutation.mutate({
                                    reportId: r.reportId,
                                    action: 'reviewed',
                                    adminNote: draftNote,
                                  })
                                }
                                className="h-8 rounded-full border-[#330066]/30 px-3 text-xs font-bold text-[#330066] hover:bg-[#F2EFF7]"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Mark Reviewed
                              </Button>

                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={reportMutation.isPending}
                                onClick={() =>
                                  reportMutation.mutate({
                                    reportId: r.reportId,
                                    action: 'dismissed',
                                    adminNote: draftNote,
                                  })
                                }
                                className="h-8 rounded-full border-[#DCD3EC] px-3 text-xs font-semibold text-[#4B3D60] hover:bg-[#FAF9FC]"
                              >
                                Dismiss
                              </Button>

                              <Button
                                type="button"
                                size="sm"
                                disabled={cannotBan || reportMutation.isPending}
                                onClick={() =>
                                  setConfirmAction({
                                    kind: 'ban_report',
                                    reportId: r.reportId,
                                    reportedName: r.reportedName,
                                    reportedStudentEmail: r.reportedEmail,
                                    initialNote: draftNote,
                                  })
                                }
                                className="h-8 rounded-full bg-[#BE123C] px-3 text-xs font-bold text-white hover:bg-[#9F1239] disabled:opacity-45"
                              >
                                <Ban className="h-3.5 w-3.5" />
                                {r.reportedRole === 'banned'
                                  ? 'Suspended'
                                  : 'Ban User'}
                              </Button>
                            </div>
                          </div>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </section>
          </TabsContent>

          {/* ==============================================================
              TAB 2: BAN APPEALS
             ============================================================== */}
          <TabsContent value="appeals">
            <section className="overflow-hidden rounded-xl border border-[#DCD3EC] bg-white shadow-[0_8px_24px_-12px_rgba(27,17,43,0.08)]">
              <div className="flex flex-col gap-3 border-b border-[#E5DFEF] bg-[#FAF9FC] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#65577B]"
                    aria-hidden="true"
                  />
                  <Input
                    value={appealSearch}
                    onChange={(e) => setAppealSearch(e.target.value)}
                    placeholder="Search appeals by student name, ID, email, or statement..."
                    aria-label="Search ban appeals"
                    className="h-9 bg-white pl-9 text-sm text-[#14111D]"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Select
                    value={appealStatusFilter}
                    onValueChange={(v) =>
                      setAppealStatusFilter(v as 'all' | AppealStatus)
                    }
                  >
                    <SelectTrigger
                      aria-label="Filter appeal status"
                      className="h-9 w-[160px] bg-white text-xs font-semibold text-[#14111D]"
                    >
                      <SelectValue placeholder="All statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="approved">Approved</SelectItem>
                      <SelectItem value="rejected">Rejected</SelectItem>
                    </SelectContent>
                  </Select>
                  {(appealSearch || appealStatusFilter !== 'all') && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setAppealSearch('')
                        setAppealStatusFilter('all')
                      }}
                      className="h-9 border-[#DCD3EC] bg-white text-xs font-semibold text-[#4B3D60]"
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </div>

              {filteredAppeals.length === 0 ? (
                <div className="px-6 py-14 text-center">
                  <Gavel
                    className="mx-auto h-9 w-9 text-[#C7B9DF]"
                    aria-hidden="true"
                  />
                  <p className="mt-3 text-sm font-semibold text-[#14111D]">
                    {res.data.appeals.length === 0
                      ? 'No ban appeals submitted yet.'
                      : 'No appeals match your current filters.'}
                  </p>
                  <p className="mt-1 text-xs text-[#65577B]">
                    One-time suspension appeals submitted from /banned appear
                    here for approval or final rejection.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#E5DFEF]">
                  {filteredAppeals.map((a) => {
                    const draftNote = appealNotes[a.appealId] ?? ''
                    return (
                      <article
                        key={a.appealId}
                        className="px-4 py-5 transition-colors hover:bg-[#FAF9FC]/70 sm:px-6"
                      >
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                          <div className="min-w-0 flex-1 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-bold text-[#65577B] tabular-nums">
                                #{a.appealId}
                              </span>
                              <Badge
                                variant="outline"
                                className={`text-xs font-bold capitalize ${APPEAL_BADGE_MAP[a.status]}`}
                              >
                                {a.status}
                              </Badge>
                              <span className="font-bold text-[#14111D]">
                                {a.userName}
                              </span>
                              {a.studentId && (
                                <span className="font-mono text-xs text-[#330066] tabular-nums">
                                  {a.studentId}
                                </span>
                              )}
                              <span className="text-xs text-[#4B3D60]">
                                · {a.campusShort}
                              </span>
                              <span className="font-mono text-xs text-[#65577B]">
                                · {formatShortDate(a.createdAt)}
                              </span>
                            </div>

                            <p className="max-w-3xl rounded-md border border-[#E5DFEF] bg-[#FAF9FC] px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap text-[#14111D]">
                              {a.content}
                            </p>

                            {a.adminNote && (
                              <p className="text-xs text-[#4B3D60]">
                                <span className="font-bold text-[#330066]">
                                  Decision note:
                                </span>{' '}
                                {a.adminNote}
                              </p>
                            )}
                          </div>

                          {a.status === 'pending' && (
                            <div className="flex w-full shrink-0 flex-col gap-2 lg:w-[320px]">
                              <Input
                                value={draftNote}
                                maxLength={500}
                                onChange={(e) =>
                                  setAppealNotes((prev) => ({
                                    ...prev,
                                    [a.appealId]: e.target.value,
                                  }))
                                }
                                placeholder="Optional decision feedback..."
                                aria-label={`Decision note for appeal ${a.appealId}`}
                                className="h-9 bg-[#FAF9FC] text-xs text-[#14111D]"
                              />
                              <div className="flex flex-wrap items-center gap-2">
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={appealMutation.isPending}
                                  onClick={() =>
                                    appealMutation.mutate({
                                      appealId: a.appealId,
                                      action: 'approve',
                                      adminNote: draftNote,
                                    })
                                  }
                                  className="h-8 rounded-full bg-[#0B5E48] px-3.5 text-xs font-bold text-white hover:bg-[#094D3B]"
                                >
                                  {appealMutation.isPending ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <UserCheck className="h-3.5 w-3.5" />
                                  )}
                                  Approve &amp; Reinstate
                                </Button>

                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={appealMutation.isPending}
                                  onClick={() =>
                                    setConfirmAction({
                                      kind: 'reject_appeal',
                                      appealId: a.appealId,
                                      userName: a.userName,
                                      studentId: a.studentId,
                                      initialNote: draftNote,
                                    })
                                  }
                                  className="h-8 rounded-full bg-[#BE123C] px-3.5 text-xs font-bold text-white hover:bg-[#9F1239]"
                                >
                                  Reject Permanently
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </section>
          </TabsContent>

          {/* ==============================================================
              TAB 3: ORDERS OVERSIGHT
             ============================================================== */}
          <TabsContent value="orders">
            <section className="overflow-hidden rounded-xl border border-[#DCD3EC] bg-white shadow-[0_8px_24px_-12px_rgba(27,17,43,0.08)]">
              <div className="flex flex-col gap-3 border-b border-[#E5DFEF] bg-[#FAF9FC] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#65577B]"
                    aria-hidden="true"
                  />
                  <Input
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search by #order ID, gig title, buyer, seller, or STEP-TXN ref..."
                    aria-label="Search orders"
                    className="h-9 bg-white pl-9 text-sm text-[#14111D]"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Select
                    value={orderStatusFilter}
                    onValueChange={(v) =>
                      setOrderStatusFilter(v as 'all' | OrderStatus)
                    }
                  >
                    <SelectTrigger
                      aria-label="Filter order status"
                      className="h-9 w-[160px] bg-white text-xs font-semibold text-[#14111D]"
                    >
                      <SelectValue placeholder="All statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      {ORDER_STATUSES.map((st) => (
                        <SelectItem key={st} value={st} className="capitalize">
                          {st}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {(orderSearch || orderStatusFilter !== 'all') && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setOrderSearch('')
                        setOrderStatusFilter('all')
                      }}
                      className="h-9 border-[#DCD3EC] bg-white text-xs font-semibold text-[#4B3D60]"
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="px-6 py-14 text-center">
                  <ClipboardList
                    className="mx-auto h-9 w-9 text-[#C7B9DF]"
                    aria-hidden="true"
                  />
                  <p className="mt-3 text-sm font-semibold text-[#14111D]">
                    No orders match your current filters.
                  </p>
                </div>
              ) : (
                <>
                  <div className="hidden overflow-x-auto lg:block">
                    <Table className="text-left text-sm">
                      <TableHeader className="border-b border-[#E5DFEF] bg-[#FAF9FC]">
                        <TableRow className="hover:bg-transparent">
                          <TableHead className="px-3 py-3 text-xs font-bold uppercase tracking-wider text-[#330066]">
                            Order
                          </TableHead>
                          <TableHead className="px-3 py-3 text-xs font-bold uppercase tracking-wider text-[#330066]">
                            Gig &amp; Amount
                          </TableHead>
                          <TableHead className="px-3 py-3 text-xs font-bold uppercase tracking-wider text-[#330066]">
                            Buyer / Seller
                          </TableHead>
                          <TableHead className="px-3 py-3 text-xs font-bold uppercase tracking-wider text-[#330066]">
                            Settlement Proof
                          </TableHead>
                          <TableHead className="px-3 py-3 text-xs font-bold uppercase tracking-wider text-[#330066]">
                            Status
                          </TableHead>
                          <TableHead className="px-3 py-3 text-xs font-bold uppercase tracking-wider text-[#330066]">
                            Override
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody className="divide-y divide-[#E5DFEF]">
                        {filteredOrders.map((o) => {
                          const draftStatus =
                            orderStatusDrafts[o.orderId] ?? o.status
                          const unchanged = draftStatus === o.status
                          return (
                            <TableRow
                              key={o.orderId}
                              className="hover:bg-[#FAF9FC]/70"
                            >
                              <TableCell className="px-3 py-3 align-top">
                                <div className="font-mono text-xs font-bold text-[#330066] tabular-nums">
                                  #{o.orderId}
                                </div>
                                <div className="mt-0.5 font-mono text-xs text-[#65577B]">
                                  {formatShortDate(o.createdAt)}
                                </div>
                              </TableCell>

                              <TableCell className="max-w-[190px] px-3 py-3 align-top">
                                <Link
                                  to="/gigs/$gigId"
                                  params={{ gigId: String(o.gigId) }}
                                  className="line-clamp-2 font-semibold text-[#14111D] hover:text-[#330066] hover:underline"
                                >
                                  {o.gigTitle}
                                </Link>
                                <div className="mt-0.5 font-mono text-xs font-bold text-[#330066] tabular-nums">
                                  {formatRm(o.price)}
                                </div>
                              </TableCell>

                              <TableCell className="px-3 py-3 align-top text-xs">
                                <div>
                                  <span className="font-semibold text-[#65577B]">
                                    Buyer:{' '}
                                  </span>
                                  <span className="font-medium text-[#14111D]">
                                    {o.buyerName}
                                  </span>{' '}
                                  <span className="text-[#65577B]">
                                    ({o.buyerCampusShort})
                                  </span>
                                </div>
                                <div className="mt-1">
                                  <span className="font-semibold text-[#65577B]">
                                    Seller:{' '}
                                  </span>
                                  <span className="font-medium text-[#14111D]">
                                    {o.sellerName}
                                  </span>{' '}
                                  <span className="text-[#65577B]">
                                    ({o.sellerCampusShort})
                                  </span>
                                </div>
                              </TableCell>

                              <TableCell className="px-3 py-3 align-top text-xs">
                                {o.transactionReference ? (
                                  <div>
                                    <div className="font-mono font-semibold text-[#330066]">
                                      {o.transactionReference}
                                    </div>
                                    <div className="text-[#4B3D60]">
                                      {o.transactionBankName}
                                    </div>
                                  </div>
                                ) : o.paymentProofPath ? (
                                  <a
                                    href={o.paymentProofPath}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 font-semibold text-[#330066] underline-offset-2 hover:underline"
                                  >
                                    <span>View Proof</span>
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                ) : (
                                  <span className="text-[#65577B]">—</span>
                                )}
                              </TableCell>

                              <TableCell className="px-3 py-3 align-top">
                                <Badge
                                  variant="outline"
                                  className={`text-xs font-bold capitalize ${ORDER_BADGE_MAP[o.status]}`}
                                >
                                  {o.status}
                                </Badge>
                              </TableCell>

                              <TableCell className="px-3 py-3 align-top">
                                <div className="flex items-center gap-2">
                                  <Select
                                    value={draftStatus}
                                    onValueChange={(val) =>
                                      setOrderStatusDrafts((prev) => ({
                                        ...prev,
                                        [o.orderId]: val as OrderStatus,
                                      }))
                                    }
                                  >
                                    <SelectTrigger
                                      aria-label={`Override status for order ${o.orderId}`}
                                      className="h-8 w-[114px] bg-white text-xs font-semibold capitalize text-[#14111D]"
                                    >
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {ORDER_STATUSES.map((st) => (
                                        <SelectItem
                                          key={st}
                                          value={st}
                                          className="capitalize"
                                        >
                                          {st}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                  <Button
                                    type="button"
                                    size="sm"
                                    disabled={
                                      unchanged || orderMutation.isPending
                                    }
                                    onClick={() =>
                                      setConfirmAction({
                                        kind: 'override_order',
                                        orderId: o.orderId,
                                        gigTitle: o.gigTitle,
                                        currentStatus: o.status,
                                        nextStatus: draftStatus,
                                      })
                                    }
                                    className="h-8 rounded-full px-3 text-xs font-bold disabled:opacity-45"
                                  >
                                    Override
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Mobile Orders List */}
                  <div className="divide-y divide-[#E5DFEF] lg:hidden">
                    {filteredOrders.map((o) => {
                      const draftStatus =
                        orderStatusDrafts[o.orderId] ?? o.status
                      const unchanged = draftStatus === o.status
                      return (
                        <div key={o.orderId} className="space-y-2.5 p-4">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-bold text-[#330066] tabular-nums">
                              #{o.orderId} · {formatRm(o.price)}
                            </span>
                            <Badge
                              variant="outline"
                              className={`text-xs font-bold capitalize ${ORDER_BADGE_MAP[o.status]}`}
                            >
                              {o.status}
                            </Badge>
                          </div>
                          <div className="text-sm font-bold text-[#14111D]">
                            {o.gigTitle}
                          </div>
                          <div className="text-xs text-[#4B3D60]">
                            Buyer: {o.buyerName} · Seller: {o.sellerName}
                          </div>
                          {o.transactionReference && (
                            <div className="font-mono text-xs text-[#330066]">
                              {o.transactionReference} ({o.transactionBankName})
                            </div>
                          )}
                          <div className="flex items-center gap-2 pt-1">
                            <Select
                              value={draftStatus}
                              onValueChange={(val) =>
                                setOrderStatusDrafts((prev) => ({
                                  ...prev,
                                  [o.orderId]: val as OrderStatus,
                                }))
                              }
                            >
                              <SelectTrigger className="h-8 flex-1 bg-white text-xs font-semibold capitalize">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {ORDER_STATUSES.map((st) => (
                                  <SelectItem
                                    key={st}
                                    value={st}
                                    className="capitalize"
                                  >
                                    {st}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Button
                              type="button"
                              size="sm"
                              disabled={unchanged || orderMutation.isPending}
                              onClick={() =>
                                setConfirmAction({
                                  kind: 'override_order',
                                  orderId: o.orderId,
                                  gigTitle: o.gigTitle,
                                  currentStatus: o.status,
                                  nextStatus: draftStatus,
                                })
                              }
                              className="h-8 rounded-full px-3 text-xs font-bold"
                            >
                              Override
                            </Button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </>
              )}
            </section>
          </TabsContent>

          {/* ==============================================================
              TAB 4: USER MANAGEMENT
             ============================================================== */}
          <TabsContent value="users">
            <section className="overflow-hidden rounded-xl border border-[#DCD3EC] bg-white shadow-[0_8px_24px_-12px_rgba(27,17,43,0.08)]">
              <div className="flex flex-col gap-3 border-b border-[#E5DFEF] bg-[#FAF9FC] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#65577B]"
                    aria-hidden="true"
                  />
                  <Input
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search users by name, student ID, email, or campus..."
                    aria-label="Search users"
                    className="h-9 bg-white pl-9 text-sm text-[#14111D]"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Select
                    value={userRoleFilter}
                    onValueChange={(v) =>
                      setUserRoleFilter(v as 'all' | UserRole)
                    }
                  >
                    <SelectTrigger
                      aria-label="Filter user role"
                      className="h-9 w-[150px] bg-white text-xs font-semibold text-[#14111D]"
                    >
                      <SelectValue placeholder="All roles" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Roles</SelectItem>
                      <SelectItem value="student">Student</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="banned">Banned</SelectItem>
                    </SelectContent>
                  </Select>
                  {(userSearch || userRoleFilter !== 'all') && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setUserSearch('')
                        setUserRoleFilter('all')
                      }}
                      className="h-9 border-[#DCD3EC] bg-white text-xs font-semibold text-[#4B3D60]"
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </div>

              {filteredUsers.length === 0 ? (
                <div className="px-6 py-14 text-center">
                  <Users
                    className="mx-auto h-9 w-9 text-[#C7B9DF]"
                    aria-hidden="true"
                  />
                  <p className="mt-3 text-sm font-semibold text-[#14111D]">
                    No users match your current filters.
                  </p>
                </div>
              ) : (
                <>
                  <div className="hidden overflow-x-auto lg:block">
                    <Table className="text-left text-sm">
                      <TableHeader className="border-b border-[#E5DFEF] bg-[#FAF9FC]">
                        <TableRow className="hover:bg-transparent">
                          <TableHead className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-[#330066]">
                            Student
                          </TableHead>
                          <TableHead className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-[#330066]">
                            Student ID
                          </TableHead>
                          <TableHead className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-[#330066]">
                            Campus
                          </TableHead>
                          <TableHead className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-[#330066]">
                            Status
                          </TableHead>
                          <TableHead className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-[#330066]">
                            Activity
                          </TableHead>
                          <TableHead className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-[#330066]">
                            Actions
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody className="divide-y divide-[#E5DFEF]">
                        {filteredUsers.map((u) => {
                          const isProtected =
                            u.userId === currentAdminId || u.role === 'admin'
                          return (
                            <TableRow
                              key={u.userId}
                              className="hover:bg-[#FAF9FC]/70"
                            >
                              <TableCell className="px-4 py-3.5 align-top">
                                {u.role !== 'banned' ? (
                                  <Link
                                    to="/profile/$userId"
                                    params={{ userId: String(u.userId) }}
                                    search={{ preview: undefined }}
                                    className="font-bold text-[#14111D] hover:text-[#330066] hover:underline"
                                  >
                                    {u.name}
                                  </Link>
                                ) : (
                                  <span className="font-bold text-[#14111D]">
                                    {u.name}
                                  </span>
                                )}
                                <div className="font-mono text-xs text-[#65577B]">
                                  {u.email}
                                </div>
                              </TableCell>

                              <TableCell className="px-4 py-3.5 align-top font-mono text-xs font-semibold text-[#330066] tabular-nums">
                                {u.studentId}
                              </TableCell>

                              <TableCell className="px-4 py-3.5 align-top text-xs text-[#4B3D60]">
                                <div>{u.campusShort}</div>
                                <div className="font-mono text-xs text-[#65577B]">
                                  Joined {formatShortDate(u.createdAt)}
                                </div>
                              </TableCell>

                              <TableCell className="px-4 py-3.5 align-top">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <Badge
                                    variant="outline"
                                    className={`text-xs font-bold capitalize ${ROLE_BADGE_MAP[u.role]}`}
                                  >
                                    {u.role}
                                  </Badge>
                                  <Badge
                                    variant="outline"
                                    className={`text-xs font-semibold ${
                                      u.isVerified
                                        ? 'border-[#0F7B5F]/35 bg-[#F1F8F5] text-[#0B5E48]'
                                        : 'border-[#B89200]/40 bg-[#FFFBE8] text-[#8A6D00]'
                                    }`}
                                  >
                                    {u.isVerified ? 'Verified' : 'Unverified'}
                                  </Badge>
                                </div>
                              </TableCell>

                              <TableCell className="px-4 py-3.5 align-top font-mono text-xs text-[#4B3D60] tabular-nums">
                                <div>{u.activeGigCount} active gigs</div>
                                <div>{u.reportCount} reports</div>
                              </TableCell>

                              <TableCell className="px-4 py-3.5 align-top">
                                {isProtected ? (
                                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#65577B]">
                                    <ShieldCheck className="h-3.5 w-3.5 text-[#330066]" />
                                    Protected
                                  </span>
                                ) : (
                                  <div className="flex flex-wrap items-center gap-2">
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="outline"
                                      disabled={userMutation.isPending}
                                      onClick={() =>
                                        userMutation.mutate({
                                          targetUserId: u.userId,
                                          action: u.isVerified
                                            ? 'unverify'
                                            : 'verify',
                                        })
                                      }
                                      className="h-8 rounded-full border-[#DCD3EC] px-3 text-xs font-semibold text-[#330066]"
                                    >
                                      {u.isVerified ? 'Unverify' : 'Verify'}
                                    </Button>

                                    {u.role === 'student' ? (
                                      <Button
                                        type="button"
                                        size="sm"
                                        disabled={userMutation.isPending}
                                        onClick={() =>
                                          setConfirmAction({
                                            kind: 'ban_user',
                                            userId: u.userId,
                                            userName: u.name,
                                            studentId: u.studentId,
                                          })
                                        }
                                        className="h-8 rounded-full bg-[#BE123C] px-3 text-xs font-bold text-white hover:bg-[#9F1239]"
                                      >
                                        Ban
                                      </Button>
                                    ) : (
                                      <Button
                                        type="button"
                                        size="sm"
                                        disabled={userMutation.isPending}
                                        onClick={() =>
                                          userMutation.mutate({
                                            targetUserId: u.userId,
                                            action: 'unban',
                                          })
                                        }
                                        className="h-8 rounded-full bg-[#0B5E48] px-3 text-xs font-bold text-white hover:bg-[#094D3B]"
                                      >
                                        Reinstate
                                      </Button>
                                    )}
                                  </div>
                                )}
                              </TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Mobile Users List */}
                  <div className="divide-y divide-[#E5DFEF] lg:hidden">
                    {filteredUsers.map((u) => {
                      const isProtected =
                        u.userId === currentAdminId || u.role === 'admin'
                      return (
                        <div key={u.userId} className="space-y-2 p-4">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="font-bold text-[#14111D]">
                                {u.name}
                              </div>
                              <div className="font-mono text-xs text-[#65577B]">
                                {u.studentId} · {u.campusShort}
                              </div>
                            </div>
                            <Badge
                              variant="outline"
                              className={`text-xs font-bold capitalize ${ROLE_BADGE_MAP[u.role]}`}
                            >
                              {u.role}
                            </Badge>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B3D60]">
                            <span>{u.isVerified ? 'Verified' : 'Unverified'}</span>
                            <span>·</span>
                            <span className="font-mono tabular-nums">
                              {u.activeGigCount} gigs
                            </span>
                            <span>·</span>
                            <span className="font-mono tabular-nums">
                              {u.reportCount} reports
                            </span>
                          </div>
                          {!isProtected && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={userMutation.isPending}
                                onClick={() =>
                                  userMutation.mutate({
                                    targetUserId: u.userId,
                                    action: u.isVerified ? 'unverify' : 'verify',
                                  })
                                }
                                className="h-8 rounded-full border-[#DCD3EC] px-3 text-xs font-semibold text-[#330066]"
                              >
                                {u.isVerified ? 'Unverify' : 'Verify'}
                              </Button>
                              {u.role === 'student' ? (
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={userMutation.isPending}
                                  onClick={() =>
                                    setConfirmAction({
                                      kind: 'ban_user',
                                      userId: u.userId,
                                      userName: u.name,
                                      studentId: u.studentId,
                                    })
                                  }
                                  className="h-8 rounded-full bg-[#BE123C] px-3 text-xs font-bold text-white hover:bg-[#9F1239]"
                                >
                                  Ban
                                </Button>
                              ) : (
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={userMutation.isPending}
                                  onClick={() =>
                                    userMutation.mutate({
                                      targetUserId: u.userId,
                                      action: 'unban',
                                    })
                                  }
                                  className="h-8 rounded-full bg-[#0B5E48] px-3 text-xs font-bold text-white hover:bg-[#094D3B]"
                                >
                                  Reinstate
                                </Button>
                              )}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </>
              )}
            </section>
          </TabsContent>

          {/* ==============================================================
              TAB 5: FEEDBACK INBOX
             ============================================================== */}
          <TabsContent value="feedback">
            <section className="overflow-hidden rounded-xl border border-[#DCD3EC] bg-white shadow-[0_8px_24px_-12px_rgba(27,17,43,0.08)]">
              <div className="flex flex-col gap-3 border-b border-[#E5DFEF] bg-[#FAF9FC] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#65577B]"
                    aria-hidden="true"
                  />
                  <Input
                    value={feedbackSearch}
                    onChange={(e) => setFeedbackSearch(e.target.value)}
                    placeholder="Search feedback by name, email, campus, or message..."
                    aria-label="Search feedback"
                    className="h-9 bg-white pl-9 text-sm text-[#14111D]"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Select
                    value={feedbackNatureFilter}
                    onValueChange={setFeedbackNatureFilter}
                  >
                    <SelectTrigger
                      aria-label="Filter feedback category"
                      className="h-9 w-[160px] bg-white text-xs font-semibold text-[#14111D]"
                    >
                      <SelectValue placeholder="All categories" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Categories</SelectItem>
                      <SelectItem value="Complaint">Complaint</SelectItem>
                      <SelectItem value="Suggestion">Suggestion</SelectItem>
                      <SelectItem value="Compliment">Compliment</SelectItem>
                    </SelectContent>
                  </Select>
                  {(feedbackSearch || feedbackNatureFilter !== 'all') && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setFeedbackSearch('')
                        setFeedbackNatureFilter('all')
                      }}
                      className="h-9 border-[#DCD3EC] bg-white text-xs font-semibold text-[#4B3D60]"
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </div>

              {filteredFeedbacks.length === 0 ? (
                <div className="px-6 py-14 text-center">
                  <MessageSquareText
                    className="mx-auto h-9 w-9 text-[#C7B9DF]"
                    aria-hidden="true"
                  />
                  <p className="mt-3 text-sm font-semibold text-[#14111D]">
                    {res.data.feedbacks.length === 0
                      ? 'No feedback entries yet.'
                      : 'No feedback matches your current filters.'}
                  </p>
                  <p className="mt-1 text-xs text-[#65577B]">
                    Student feedback, suggestions, and complaints submitted on
                    UiTM STEP will appear here.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#E5DFEF]">
                  {filteredFeedbacks.map((f) => (
                    <article key={f.id} className="space-y-2 px-4 py-4 sm:px-6">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#65577B] tabular-nums">
                            #{f.id}
                          </span>
                          {f.nature && (
                            <Badge
                              variant="outline"
                              className="border-[#DCD3EC] bg-[#F8F6FC] text-xs font-bold text-[#330066]"
                            >
                              {f.nature}
                            </Badge>
                          )}
                          <span className="text-sm font-bold text-[#14111D]">
                            {f.name || 'Anonymous Student'}
                          </span>
                          {f.campus && (
                            <span className="text-xs text-[#4B3D60]">
                              · {f.campus}
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-xs text-[#65577B]">
                          {formatShortDate(f.createdAt)}
                        </span>
                      </div>
                      {f.email && (
                        <div className="font-mono text-xs text-[#65577B]">
                          {f.email}
                          {f.phone ? ` · ${f.phone}` : ''}
                        </div>
                      )}
                      {f.message && (
                        <p className="max-w-3xl text-sm leading-relaxed text-[#14111D]">
                          {f.message}
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>
          </TabsContent>
        </Tabs>

        <Separator className="my-10 bg-transparent" />
      </main>

      <AdminModerationDialog
        action={confirmAction}
        isPending={isDialogPending}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleDialogConfirm}
      />

      <Footer />
    </div>
  )
}
