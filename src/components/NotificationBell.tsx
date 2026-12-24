import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import {
  Bell,
  BellOff,
  CheckCheck,
  CheckCircle2,
  CreditCard,
  Flag,
  Gavel,
  MessageSquareText,
  Package,
  PackageCheck,
  Star,
  XCircle,
} from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'
import type { AuthUser } from '../server/auth'
import {
  listMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationItem,
  type NotificationType,
} from '../server/notifications'

interface NotificationBellProps {
  currentUser: AuthUser
}

function formatRelativeTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000))
  if (diffSec < 60) return 'now'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  const diffDay = Math.floor(diffHr / 24)
  if (diffDay < 7) return `${diffDay}d ago`
  return date.toLocaleDateString('en-MY', {
    day: 'numeric',
    month: 'short',
  })
}

function getNotificationMeta(type: NotificationType): {
  Icon: typeof Package
  chipClass: string
} {
  switch (type) {
    case 'order_paid':
      return {
        Icon: CreditCard,
        chipClass: 'border-[#0F7B5F]/30 bg-[#F1F8F5] text-[#0B5E48]',
      }
    case 'order_completed':
      return {
        Icon: CheckCircle2,
        chipClass: 'border-[#0F7B5F]/30 bg-[#F1F8F5] text-[#0B5E48]',
      }
    case 'order_delivered':
      return {
        Icon: PackageCheck,
        chipClass: 'border-[#330066]/25 bg-[#F2EFF7] text-[#330066]',
      }
    case 'order_cancelled':
      return {
        Icon: XCircle,
        chipClass: 'border-rose-300 bg-rose-50 text-[#BE123C]',
      }
    case 'review_received':
      return {
        Icon: Star,
        chipClass: 'border-[#B89200]/35 bg-[#FFFBE8] text-[#8A6D00]',
      }
    case 'report_submitted':
    case 'report_resolved':
      return {
        Icon: Flag,
        chipClass: 'border-rose-300 bg-rose-50 text-[#BE123C]',
      }
    case 'appeal_submitted':
    case 'appeal_resolved':
      return {
        Icon: Gavel,
        chipClass: 'border-rose-300 bg-rose-50 text-[#BE123C]',
      }
    case 'feedback_submitted':
      return {
        Icon: MessageSquareText,
        chipClass: 'border-[#330066]/25 bg-[#F2EFF7] text-[#330066]',
      }
    case 'order_created':
    case 'order_status_admin':
    default:
      return {
        Icon: Package,
        chipClass: 'border-[#330066]/25 bg-[#F2EFF7] text-[#330066]',
      }
  }
}

export function NotificationBell({ currentUser }: NotificationBellProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const [announcement, setAnnouncement] = useState('')

  const queryKey = ['notifications', currentUser.userId] as const

  const { data, isLoading, refetch } = useQuery({
    queryKey,
    queryFn: () => listMyNotifications(),
    refetchInterval: 15_000,
    refetchIntervalInBackground: false,
  })

  const unreadCount = data?.unreadCount ?? 0
  const allItems = data?.items ?? []
  const visibleItems =
    filter === 'unread' ? allItems.filter((item) => !item.isRead) : allItems

  const markOneMutation = useMutation({
    mutationFn: (notificationId: number) =>
      markNotificationRead({ data: { notificationId } }),
    onMutate: async (notificationId) => {
      await queryClient.cancelQueries({ queryKey })
      const previous = queryClient.getQueryData<{
        authenticated: boolean
        unreadCount: number
        items: NotificationItem[]
      }>(queryKey)

      if (previous) {
        const target = previous.items.find(
          (item) => item.notificationId === notificationId,
        )
        const wasUnread = Boolean(target && !target.isRead)
        queryClient.setQueryData(queryKey, {
          ...previous,
          unreadCount: wasUnread
            ? Math.max(0, previous.unreadCount - 1)
            : previous.unreadCount,
          items: previous.items.map((item) =>
            item.notificationId === notificationId
              ? { ...item, isRead: true }
              : item,
          ),
        })
      }
      return { previous }
    },
    onError: (_err, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKey, context.previous)
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey })
    },
  })

  const markAllMutation = useMutation({
    mutationFn: () => markAllNotificationsRead(),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey })
      const previous = queryClient.getQueryData<{
        authenticated: boolean
        unreadCount: number
        items: NotificationItem[]
      }>(queryKey)

      if (previous) {
        queryClient.setQueryData(queryKey, {
          ...previous,
          unreadCount: 0,
          items: previous.items.map((item) => ({ ...item, isRead: true })),
        })
      }
      setAnnouncement('All notifications marked as read.')
      return { previous }
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKey, context.previous)
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey })
    },
  })

  function navigateToNotification(rawHref: string) {
    if (!rawHref.startsWith('/') || rawHref.startsWith('//')) return
    const [pathname, queryString] = rawHref.split('?')
    const params = new URLSearchParams(queryString ?? '')

    if (pathname === '/dashboard') {
      const modeParam = params.get('mode')
      void navigate({
        to: '/dashboard',
        search: {
          mode:
            modeParam === 'buying' || modeParam === 'selling'
              ? modeParam
              : undefined,
          search: undefined,
          status: undefined,
        },
      })
      return
    }

    if (pathname === '/admin') {
      const tabParam = params.get('tab')
      const validTabs = [
        'reports',
        'appeals',
        'orders',
        'users',
        'feedback',
      ] as const
      const tab = validTabs.find((t) => t === tabParam)
      void navigate({ to: '/admin', search: { tab } })
      return
    }

    const gigMatch = /^\/gigs\/(\d+)$/.exec(pathname)
    if (gigMatch) {
      void navigate({
        to: '/gigs/$gigId',
        params: { gigId: gigMatch[1] },
      })
      return
    }

    if (pathname === '/profile') {
      void navigate({ to: '/profile' })
      return
    }

    if (pathname === '/banned') {
      void navigate({ to: '/banned' })
      return
    }

    void navigate({ to: '/' })
  }

  function handleSelect(item: NotificationItem) {
    if (!item.isRead) {
      markOneMutation.mutate(item.notificationId)
    }
    setOpen(false)
    navigateToNotification(item.href)
  }

  const bellLabel =
    unreadCount > 0
      ? `Notifications, ${unreadCount} unread`
      : 'Notifications'

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen)
        if (nextOpen) {
          void refetch()
        }
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={bellLabel}
          className="relative h-9 w-9 rounded-full border border-white/25 bg-white/10 text-white hover:bg-white/15 hover:text-[#FFD700] focus-visible:outline-[#FFD700]"
        >
          <Bell className="h-4 w-4" aria-hidden="true" />
          {unreadCount > 0 && (
            <span className="pointer-events-none absolute -top-1 -right-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FFD700] px-1 font-mono text-xs font-bold leading-none text-[#330066] tabular-nums shadow-sm">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={14}
        className="w-[min(23rem,calc(100vw-2rem))] overflow-hidden p-0"
      >
        <div className="border-b border-[#E5DFEF] bg-white px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#330066]">
              Notifications
            </h2>
            {unreadCount > 0 && (
              <button
                type="button"
                disabled={markAllMutation.isPending}
                onClick={() => markAllMutation.mutate()}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-[#330066] transition-colors hover:bg-[#F2EFF7] focus-visible:outline-[#B89200] disabled:opacity-50"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          <div className="mt-2.5 inline-flex rounded-lg border border-[#DCD3EC] bg-[#F8F6FC] p-0.5">
            <button
              type="button"
              aria-pressed={filter === 'all'}
              onClick={() => setFilter('all')}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-[#B89200] ${
                filter === 'all'
                  ? 'bg-[#330066] text-white'
                  : 'text-[#4B3D60] hover:text-[#330066]'
              }`}
            >
              All
            </button>
            <button
              type="button"
              aria-pressed={filter === 'unread'}
              onClick={() => setFilter('unread')}
              className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-[#B89200] ${
                filter === 'unread'
                  ? 'bg-[#330066] text-white'
                  : 'text-[#4B3D60] hover:text-[#330066]'
              }`}
            >
              Unread
              {unreadCount > 0 && (
                <span className="ml-1 font-mono tabular-nums">
                  ({unreadCount > 99 ? '99+' : unreadCount})
                </span>
              )}
            </button>
          </div>
          <span aria-live="polite" className="sr-only">
            {announcement}
          </span>
        </div>

        <div className="max-h-[420px] overflow-y-auto divide-y divide-[#EDE7F6] bg-white">
          {isLoading ? (
            <div className="space-y-3 p-4">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="flex items-start gap-3">
                  <Skeleton className="h-8 w-8 shrink-0 rounded-lg bg-[#EAE3F4]" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-3.5 w-3/4 bg-[#EAE3F4]" />
                    <Skeleton className="h-3 w-full bg-[#F2EFF7]" />
                  </div>
                </div>
              ))}
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="px-6 py-10 text-center">
              <BellOff
                className="mx-auto h-7 w-7 text-[#C7B9DF]"
                aria-hidden="true"
              />
              <p className="mt-2.5 text-sm font-semibold text-[#14111D]">
                {filter === 'unread' ? 'All caught up' : 'No notifications yet'}
              </p>
              <p className="mt-1 text-xs text-[#65577B]">
                {filter === 'unread'
                  ? 'You have no unread alerts right now.'
                  : 'Order updates, reviews, and moderation alerts will appear here.'}
              </p>
            </div>
          ) : (
            visibleItems.map((item) => {
              const { Icon, chipClass } = getNotificationMeta(item.type)
              return (
                <button
                  key={item.notificationId}
                  type="button"
                  onClick={() => handleSelect(item)}
                  className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-[#F2EFF7]/80 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#B89200] ${
                    item.isRead ? 'bg-white' : 'bg-[#FAF8FD]'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${chipClass}`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-xs font-bold text-[#14111D]">
                        {item.title}
                      </p>
                      <span className="shrink-0 font-mono text-xs text-[#65577B] tabular-nums">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[#4B3D60]">
                      {item.body}
                    </p>
                  </div>

                  {!item.isRead && (
                    <span
                      aria-label="Unread"
                      className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#330066]"
                    />
                  )}
                </button>
              )
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
