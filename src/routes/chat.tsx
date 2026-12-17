import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  Check,
  CheckCheck,
  Flag,
  Loader2,
  MapPin,
  MessageSquare,
  Package,
  Search,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { z } from 'zod'
import { Alert, AlertAction, AlertDescription } from '@/components/ui/alert'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  containsUnsafeContent,
  ReportUserDialog,
  SafetyWarningDialog,
} from '../components/ChatDialogs'
import { Navbar } from '../components/Navbar'
import { formatRm, getCampusMatchValues } from '../lib/uitm'
import {
  type ChatActiveOrder,
  type ChatMessage,
  getChatThread,
  listConversations,
  markThreadRead,
  sendChatMessage,
  setTypingStatus,
} from '../server/chat'
import { transitionOrderStatus } from '../server/orders'

const chatSearchSchema = z.object({
  user: z.coerce.number().int().positive().optional().catch(undefined),
})

export const Route = createFileRoute('/chat')({
  validateSearch: (search) => chatSearchSchema.parse(search),
  component: ChatPage,
})

const AVATAR_TONES = ['bg-[#330066]', 'bg-[#0B5E48]', 'bg-[#4F1A85]'] as const

const ORDER_STAGE_BADGE: Record<ChatActiveOrder['status'], string> = {
  pending: 'border-[#B89200]/40 bg-[#FFFBE8] text-[#8A6D00]',
  paid: 'border-[#330066]/30 bg-[#F2EFF7] text-[#330066]',
  delivered: 'border-[#4F1A85]/35 bg-[#F4F1FA] text-[#4F1A85]',
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return (parts[0]?.slice(0, 2) || 'US').toUpperCase()
}

function formatMessageTime(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleTimeString('en-MY', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

function formatDateHeading(iso: string): string {
  const d = new Date(iso)
  const now = new Date()
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  )
  const startOfMsg = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const diffDays = Math.round(
    (startOfToday.getTime() - startOfMsg.getTime()) / (1000 * 60 * 60 * 24),
  )

  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  return d.toLocaleDateString('en-MY', {
    day: 'numeric',
    month: 'short',
    year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  })
}

function formatSidebarTime(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  const now = new Date()
  const isSameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  if (isSameDay) {
    return formatMessageTime(iso)
  }
  return d.toLocaleDateString('en-MY', { day: 'numeric', month: 'short' })
}

function isSameCampus(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false
  const valsA = getCampusMatchValues(a)
  const valsB = getCampusMatchValues(b)
  return valsA.some((v) => valsB.includes(v))
}

function ChatPage() {
  const { currentUser } = Route.useRouteContext()
  const search = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const queryClient = useQueryClient()

  const activePartnerId = search.user

  const [contactSearch, setContactSearch] = useState('')
  const [draft, setDraft] = useState('')
  const [optimisticMessages, setOptimisticMessages] = useState<ChatMessage[]>(
    [],
  )
  const [sendError, setSendError] = useState<string | null>(null)
  const [orderNotice, setOrderNotice] = useState<{
    tone: 'success' | 'error'
    text: string
  } | null>(null)
  const [safetyModalOpen, setSafetyModalOpen] = useState(false)
  const [pendingUnsafeText, setPendingUnsafeText] = useState<string | null>(
    null,
  )
  const [dismissedSafetyFor, setDismissedSafetyFor] = useState<
    Record<number, boolean>
  >({})
  const [reportModalOpen, setReportModalOpen] = useState(false)
  const [showScrollJump, setShowScrollJump] = useState(false)

  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const prevMessageCountRef = useRef(0)
  const lastTypingSentAtRef = useRef(0)
  const isTypingSentRef = useRef(false)
  const typingStopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const prevPartnerIdRef = useRef<number | undefined>(undefined)

  const isStudent = Boolean(
    currentUser && currentUser.role === 'student' && currentUser.isVerified,
  )

  const conversationsQuery = useQuery({
    queryKey: ['chat-conversations', activePartnerId ?? null],
    queryFn: () =>
      listConversations({
        data: activePartnerId ? { ensurePartnerId: activePartnerId } : undefined,
      }),
    enabled: isStudent,
    refetchInterval: 5000,
    refetchIntervalInBackground: false,
  })

  const threadQuery = useQuery({
    queryKey: ['chat-thread', activePartnerId],
    queryFn: () =>
      getChatThread({ data: { partnerId: activePartnerId as number } }),
    enabled: isStudent && Boolean(activePartnerId),
    refetchInterval: 2500,
    refetchIntervalInBackground: false,
  })

  const markReadMutation = useMutation({
    mutationFn: (partnerId: number) =>
      markThreadRead({ data: { partnerId } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['chat-unread-count'] })
      void queryClient.invalidateQueries({ queryKey: ['chat-conversations'] })
    },
  })

  const sendMutation = useMutation({
    mutationFn: (vars: { receiverId: number; content: string; tempId: number }) =>
      sendChatMessage({
        data: { receiverId: vars.receiverId, content: vars.content },
      }),
    onSuccess: (res, vars) => {
      setOptimisticMessages((prev) =>
        prev.filter((m) => m.messageId !== vars.tempId),
      )
      if (!res.ok) {
        setSendError(res.error)
        return
      }
      setSendError(null)
      void queryClient.invalidateQueries({
        queryKey: ['chat-thread', vars.receiverId],
      })
      void queryClient.invalidateQueries({ queryKey: ['chat-conversations'] })
    },
    onError: (_, vars) => {
      setOptimisticMessages((prev) =>
        prev.filter((m) => m.messageId !== vars.tempId),
      )
      setSendError('Could not deliver message. Please try again.')
    },
  })

  const orderActionMutation = useMutation({
    mutationFn: (vars: { orderId: number; action: 'deliver' | 'complete' }) =>
      transitionOrderStatus({ data: vars }),
    onSuccess: (res, vars) => {
      if (!res.ok) {
        setOrderNotice({ tone: 'error', text: res.error })
        return
      }
      setOrderNotice({
        tone: 'success',
        text:
          vars.action === 'deliver'
            ? `Order #${vars.orderId} marked delivered.`
            : `Order #${vars.orderId} confirmed complete.`,
      })
      void queryClient.invalidateQueries({
        queryKey: ['chat-thread', activePartnerId],
      })
      void queryClient.invalidateQueries({ queryKey: ['dashboard-data'] })
    },
  })

  function stopTypingIndicator(partnerId?: number) {
    if (typingStopTimerRef.current) {
      clearTimeout(typingStopTimerRef.current)
      typingStopTimerRef.current = null
    }
    if (isTypingSentRef.current && partnerId) {
      isTypingSentRef.current = false
      lastTypingSentAtRef.current = 0
      void setTypingStatus({ data: { partnerId, isTyping: false } })
    }
  }

  function handleDraftChange(nextValue: string) {
    setDraft(nextValue)
    if (!activePartnerId || !isStudent) return

    if (!nextValue.trim()) {
      stopTypingIndicator(activePartnerId)
      return
    }

    const now = Date.now()
    if (!isTypingSentRef.current || now - lastTypingSentAtRef.current >= 3000) {
      isTypingSentRef.current = true
      lastTypingSentAtRef.current = now
      void setTypingStatus({
        data: { partnerId: activePartnerId, isTyping: true },
      })
    }

    if (typingStopTimerRef.current) {
      clearTimeout(typingStopTimerRef.current)
    }
    const targetPartnerId = activePartnerId
    typingStopTimerRef.current = setTimeout(() => {
      stopTypingIndicator(targetPartnerId)
    }, 3500)
  }

  // Reset per-thread transient UI state when switching conversations
  useEffect(() => {
    const previousPartner = prevPartnerIdRef.current
    if (previousPartner && previousPartner !== activePartnerId) {
      stopTypingIndicator(previousPartner)
    }
    prevPartnerIdRef.current = activePartnerId
    setOptimisticMessages([])
    setSendError(null)
    setOrderNotice(null)
    setShowScrollJump(false)
    prevMessageCountRef.current = 0
  }, [activePartnerId])

  useEffect(() => {
    return () => {
      stopTypingIndicator(prevPartnerIdRef.current)
    }
  }, [])

  const threadData =
    threadQuery.data?.status === 'ok' ? threadQuery.data : null

  const combinedMessages = useMemo(() => {
    const serverMsgs = threadData?.messages ?? []
    const localPending = optimisticMessages.filter(
      (m) => m.receiverId === activePartnerId,
    )
    return [...serverMsgs, ...localPending]
  }, [threadData?.messages, optimisticMessages, activePartnerId])

  // Mark unread incoming messages as read when viewing the thread
  const hasUnreadIncoming = useMemo(() => {
    if (!threadData) return false
    return threadData.messages.some((m) => !m.isMine && !m.isRead)
  }, [threadData])

  useEffect(() => {
    if (
      activePartnerId &&
      hasUnreadIncoming &&
      !markReadMutation.isPending
    ) {
      markReadMutation.mutate(activePartnerId)
    }
  }, [activePartnerId, hasUnreadIncoming])

  // Smart auto-scroll: jump on initial load or when user is near the bottom
  useEffect(() => {
    const el = scrollContainerRef.current
    if (!el) return
    const nextCount = combinedMessages.length
    const prevCount = prevMessageCountRef.current
    prevMessageCountRef.current = nextCount

    if (nextCount === 0) return

    const distanceFromBottom =
      el.scrollHeight - el.scrollTop - el.clientHeight
    const isInitialLoad = prevCount === 0
    const lastIsMine = combinedMessages[nextCount - 1]?.isMine

    if (isInitialLoad || lastIsMine || distanceFromBottom <= 100) {
      el.scrollTo({
        top: el.scrollHeight,
        behavior: isInitialLoad ? 'auto' : 'smooth',
      })
      setShowScrollJump(false)
    } else if (nextCount > prevCount) {
      setShowScrollJump(true)
    }
  }, [combinedMessages])

  function handleThreadScroll() {
    const el = scrollContainerRef.current
    if (!el) return
    const distanceFromBottom =
      el.scrollHeight - el.scrollTop - el.clientHeight
    setShowScrollJump(distanceFromBottom > 140)
  }

  function scrollToLatest() {
    const el = scrollContainerRef.current
    if (!el) return
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
    setShowScrollJump(false)
  }

  function dispatchMessage(content: string) {
    if (!activePartnerId || !currentUser) return
    if (typingStopTimerRef.current) {
      clearTimeout(typingStopTimerRef.current)
      typingStopTimerRef.current = null
    }
    isTypingSentRef.current = false
    lastTypingSentAtRef.current = 0
    const tempId = -Date.now()
    const optimistic: ChatMessage = {
      messageId: tempId,
      senderId: currentUser.userId,
      receiverId: activePartnerId,
      content,
      status: 'sent',
      isRead: false,
      isMine: true,
      createdAt: new Date().toISOString(),
    }
    setOptimisticMessages((prev) => [...prev, optimistic])
    setDraft('')
    setSendError(null)
    sendMutation.mutate({ receiverId: activePartnerId, content, tempId })
  }

  function handleComposerSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = draft.trim()
    if (!trimmed || !activePartnerId) return

    if (containsUnsafeContent(trimmed)) {
      setPendingUnsafeText(trimmed)
      setSafetyModalOpen(true)
      return
    }
    dispatchMessage(trimmed)
  }

  // Group messages with date dividers
  const messageGroups = useMemo(() => {
    const groups: Array<{ dateLabel: string; items: ChatMessage[] }> = []
    for (const msg of combinedMessages) {
      const label = formatDateHeading(msg.createdAt)
      const lastGroup = groups[groups.length - 1]
      if (lastGroup && lastGroup.dateLabel === label) {
        lastGroup.items.push(msg)
      } else {
        groups.push({ dateLabel: label, items: [msg] })
      }
    }
    return groups
  }, [combinedMessages])

  const hasInboundUnsafeMessage = useMemo(() => {
    if (!threadData) return false
    return threadData.messages.some(
      (m) => !m.isMine && containsUnsafeContent(m.content),
    )
  }, [threadData])

  const conversations =
    conversationsQuery.data?.status === 'ok'
      ? conversationsQuery.data.conversations
      : []

  const totalUnread = useMemo(
    () => conversations.reduce((sum, c) => sum + c.unreadCount, 0),
    [conversations],
  )

  const filteredConversations = useMemo(() => {
    const q = contactSearch.trim().toLowerCase()
    if (!q) return conversations
    return conversations.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.campusShort.toLowerCase().includes(q) ||
        c.campusCode.toLowerCase().includes(q),
    )
  }, [conversations, contactSearch])

  if (!currentUser) {
    return (
      <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
        <Navbar currentUser={currentUser} />
        <main className="mx-auto w-full max-w-xl flex-1 px-4 py-16">
          <Card className="border border-[#DCD3EC] p-4 ring-0">
            <CardContent className="p-4">
              <h1 className="font-display text-2xl font-bold text-[#330066]">
                Sign in to open Student Chat
              </h1>
              <p className="mt-2 text-sm text-[#4B3D60]">
                On-platform messaging is limited to verified{' '}
                <span className="font-mono">@student.uitm.edu.my</span>{' '}
                accounts so buyers and sellers can coordinate handovers safely.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild className="rounded-full px-5 font-bold">
                  <Link to="/login">Sign In</Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="rounded-full border-[#330066] px-5 font-bold text-[#330066] hover:bg-[#F2EFF7] hover:text-[#330066]"
                >
                  <Link to="/register">Register Student ID</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    )
  }

  if (!isStudent) {
    return (
      <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
        <Navbar currentUser={currentUser} />
        <main className="mx-auto w-full max-w-xl flex-1 px-4 py-16">
          <Card className="border border-[#DCD3EC] p-4 ring-0">
            <CardContent className="p-4">
              <h1 className="font-display text-2xl font-bold text-[#330066]">
                Student messaging unavailable
              </h1>
              <p className="mt-2 text-sm text-[#4B3D60]">
                Your account ({currentUser.role}) does not have access to
                peer-to-peer student chat.
              </p>
              <div className="mt-5">
                <Button asChild className="rounded-full px-5 font-bold">
                  <Link to="/">Back to Pinboard</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    )
  }

  const showSafetyBanner = Boolean(
    activePartnerId &&
      hasInboundUnsafeMessage &&
      !dismissedSafetyFor[activePartnerId],
  )

  const partnerSameCampus = isSameCampus(
    currentUser.campus,
    threadData?.partner.campus,
  )

  return (
    <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
      <Navbar currentUser={currentUser} />

      <main className="mx-auto flex w-full max-w-[1344px] flex-1 flex-col px-3 py-4 sm:px-6 lg:px-10">
        <div className="flex h-[calc(100dvh-6rem)] min-h-[540px] overflow-hidden rounded-xl border border-[#DCD3EC] bg-white shadow-[0_6px_20px_-8px_rgba(51,0,102,0.1)]">
          {/* Left Contacts Rail */}
          <aside
            aria-label="Conversations"
            className={`w-full flex-col border-r border-[#E5DFEF] bg-[#FAF9FC] md:flex md:w-[320px] lg:w-[340px] ${
              activePartnerId ? 'hidden' : 'flex'
            }`}
          >
            <div className="border-b border-[#E5DFEF] bg-white px-4 py-3.5">
              <div className="flex items-center justify-between gap-2">
                <h1 className="font-display text-xl font-bold text-[#330066]">
                  Messages
                </h1>
                {totalUnread > 0 && (
                  <Badge
                    variant="secondary"
                    className="font-mono text-xs font-bold tabular-nums"
                  >
                    {totalUnread} unread
                  </Badge>
                )}
              </div>

              <div className="relative mt-3">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#65577B]"
                />
                <Input
                  type="search"
                  aria-label="Search conversations"
                  value={contactSearch}
                  onChange={(e) => setContactSearch(e.target.value)}
                  placeholder="Search peer or campus..."
                  className="h-9 border-[#E2DAEE] bg-[#FAF9FC] pr-3 pl-9 text-xs text-[#14111D] placeholder:text-[#65577B] focus-visible:bg-white"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2">
              {conversationsQuery.isLoading ? (
                <div className="space-y-2 p-2">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-3 p-2">
                      <Skeleton className="h-10 w-10 rounded-full" />
                      <div className="flex-1 space-y-1.5">
                        <Skeleton className="h-3.5 w-2/3" />
                        <Skeleton className="h-3 w-full" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center px-5 py-10 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#E2DAEE] bg-white text-[#330066]">
                    <MessageSquare className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <p className="mt-3 text-sm font-bold text-[#14111D]">
                    {conversations.length === 0
                      ? 'No conversations yet'
                      : 'No matching peers'}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#4B3D60]">
                    {conversations.length === 0
                      ? 'Open any student gig or active order to start chatting on-platform.'
                      : 'Try a different student name or campus branch.'}
                  </p>
                  {conversations.length === 0 && (
                    <Button
                      asChild
                      size="sm"
                      className="mt-4 rounded-full px-4 text-xs font-bold"
                    >
                      <Link
                        to="/marketplace"
                        search={{
                          search: '',
                          campus: undefined,
                          tag: '',
                          page: 1,
                        }}
                      >
                        Browse Marketplace
                      </Link>
                    </Button>
                  )}
                </div>
              ) : (
                <ul className="space-y-1">
                  {filteredConversations.map((contact) => {
                    const isSelected = contact.userId === activePartnerId
                    const sameCampus = isSameCampus(
                      currentUser.campus,
                      contact.campus,
                    )
                    const tone =
                      AVATAR_TONES[Math.abs(contact.userId) % AVATAR_TONES.length]

                    return (
                      <li key={contact.userId}>
                        <button
                          type="button"
                          onClick={() =>
                            void navigate({
                              search: { user: contact.userId },
                            })
                          }
                          aria-current={isSelected ? 'true' : undefined}
                          className={`flex w-full cursor-pointer items-start gap-3 rounded-lg border p-3 text-left transition-colors ${
                            isSelected
                              ? 'border-[#330066]/30 bg-[#F2EFF7]'
                              : 'border-transparent hover:border-[#E5DFEF] hover:bg-white'
                          }`}
                        >
                          <Avatar className="h-10 w-10 shrink-0 after:border-[#E2DAEE]">
                            {contact.profilePicture && (
                              <AvatarImage
                                src={contact.profilePicture}
                                alt=""
                              />
                            )}
                            <AvatarFallback
                              className={`font-brand text-xs font-bold text-white ${tone}`}
                            >
                              {getInitials(contact.name)}
                            </AvatarFallback>
                          </Avatar>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="truncate text-sm font-bold text-[#14111D]">
                                {contact.name}
                              </span>
                              {contact.lastMessageAt && (
                                <span className="shrink-0 font-mono text-xs text-[#65577B] tabular-nums">
                                  {formatSidebarTime(contact.lastMessageAt)}
                                </span>
                              )}
                            </div>

                            <div className="mt-0.5 flex items-center gap-1 text-xs text-[#4B3D60]">
                              {sameCampus && (
                                <MapPin
                                  aria-hidden="true"
                                  className="h-3 w-3 shrink-0 text-[#330066]"
                                />
                              )}
                              <span
                                className={
                                  sameCampus
                                    ? 'truncate font-semibold text-[#330066]'
                                    : 'truncate'
                                }
                              >
                                {contact.campusShort}
                              </span>
                            </div>

                            <div className="mt-1 flex items-center justify-between gap-2">
                              <p
                                className={`truncate text-xs ${
                                  contact.unreadCount > 0
                                    ? 'font-semibold text-[#14111D]'
                                    : 'text-[#65577B]'
                                }`}
                              >
                                {contact.lastMessage
                                  ? `${contact.lastMessageIsMine ? 'You: ' : ''}${contact.lastMessage}`
                                  : 'Start conversation'}
                              </p>
                              {contact.unreadCount > 0 && (
                                <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#FFD700] px-1.5 font-mono text-xs font-bold text-[#330066] tabular-nums">
                                  {contact.unreadCount}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </aside>

          {/* Right Thread Workspace */}
          <section
            aria-label="Active conversation"
            className={`relative flex-1 flex-col bg-white ${
              activePartnerId ? 'flex' : 'hidden md:flex'
            }`}
          >
            {!activePartnerId ? (
              <div className="flex flex-1 flex-col items-center justify-center bg-[#FAF9FC] px-6 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#DCD3EC] bg-white text-[#330066]">
                  <MessageSquare className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="font-display mt-4 text-xl font-bold text-[#330066]">
                  Your UiTM STEP Messages
                </h2>
                <p className="mt-1.5 max-w-sm text-sm text-[#4B3D60]">
                  Select a peer on the left to coordinate deliverables, campus
                  handovers, and order milestones safely on-platform.
                </p>
              </div>
            ) : threadQuery.isLoading ? (
              <div className="flex flex-1 flex-col p-6">
                <div className="flex items-center gap-3 border-b border-[#E5DFEF] pb-4">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3 w-28" />
                  </div>
                </div>
                <div className="mt-6 space-y-3">
                  <Skeleton className="h-12 w-2/3 rounded-xl" />
                  <Skeleton className="ml-auto h-12 w-1/2 rounded-xl" />
                  <Skeleton className="h-12 w-3/5 rounded-xl" />
                </div>
              </div>
            ) : threadQuery.data && threadQuery.data.status !== 'ok' ? (
              <div className="flex flex-1 flex-col items-center justify-center bg-[#FAF9FC] px-6 text-center">
                <p className="font-display text-lg font-bold text-[#330066]">
                  Conversation unavailable
                </p>
                <p className="mt-1.5 max-w-sm text-sm text-[#4B3D60]">
                  {threadQuery.data.error}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void navigate({ search: { user: undefined } })}
                  className="mt-4 rounded-full border-[#330066] text-[#330066]"
                >
                  Back to Messages
                </Button>
              </div>
            ) : threadData ? (
              <>
                {/* Peer Header */}
                <header className="flex items-center justify-between gap-3 border-b border-[#E5DFEF] bg-white px-4 py-3 sm:px-5">
                  <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Back to conversations"
                      onClick={() =>
                        void navigate({ search: { user: undefined } })
                      }
                      className="text-[#4B3D60] hover:text-[#330066] md:hidden"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </Button>

                    <Link
                      to="/profile/$userId"
                      params={{ userId: String(threadData.partner.userId) }}
                      search={{ preview: undefined }}
                      className="group flex min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline-[#330066] sm:gap-3"
                    >
                      <Avatar className="h-10 w-10 shrink-0 after:border-[#E2DAEE]">
                        {threadData.partner.profilePicture && (
                          <AvatarImage
                            src={threadData.partner.profilePicture}
                            alt=""
                          />
                        )}
                        <AvatarFallback
                          className={`font-brand text-xs font-bold text-white ${
                            AVATAR_TONES[
                              Math.abs(threadData.partner.userId) %
                                AVATAR_TONES.length
                            ]
                          }`}
                        >
                          {getInitials(threadData.partner.name)}
                        </AvatarFallback>
                      </Avatar>

                      <div className="min-w-0">
                        <h2 className="truncate text-sm font-bold text-[#14111D] group-hover:text-[#330066] group-hover:underline sm:text-base">
                          {threadData.partner.name}
                        </h2>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B3D60]">
                          <span className="inline-flex items-center gap-1 truncate">
                            <MapPin
                              aria-hidden="true"
                              className="h-3 w-3 shrink-0 text-[#330066]"
                            />
                            <span className="truncate">
                              UiTM {threadData.partner.campusShort} (
                              {threadData.partner.campusCode})
                            </span>
                          </span>
                          {partnerSameCampus && (
                            <span className="hidden rounded-full bg-[#F2EFF7] px-2 py-0.5 text-xs font-semibold text-[#330066] sm:inline-block">
                              Same campus
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="hidden items-center gap-1.5 rounded-full border border-[#E5DFEF] bg-[#FAF9FC] px-2.5 py-1 text-xs font-medium text-[#4B3D60] sm:inline-flex">
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 rounded-full ${
                          threadData.partnerIsTyping
                            ? 'bg-[#330066] animate-pulse motion-reduce:animate-none'
                            : threadQuery.isError
                              ? 'bg-[#BE123C]'
                              : threadQuery.isFetching
                                ? 'bg-[#B89200]'
                                : 'bg-[#0B5E48]'
                        }`}
                      />
                      {threadData.partnerIsTyping ? (
                        <span className="font-semibold text-[#330066]">
                          Typing...
                        </span>
                      ) : threadQuery.isError ? (
                        'Reconnecting'
                      ) : threadQuery.isFetching ? (
                        'Syncing'
                      ) : (
                        'Synced'
                      )}
                    </span>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setReportModalOpen(true)}
                      className="rounded-full border-rose-200 bg-rose-50/70 px-3 text-xs font-semibold text-[#BE123C] hover:border-rose-300 hover:bg-rose-100 hover:text-[#9F1239]"
                    >
                      <Flag className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Report</span>
                    </Button>
                  </div>
                </header>

                {/* Compact Active-Order Context Bar */}
                {threadData.activeOrder && (
                  <div className="border-b border-[#E5DFEF] bg-[#FAF9FC] px-4 py-2.5 sm:px-5">
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E2DAEE] bg-white text-[#330066]">
                          <Package className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to="/gigs/$gigId"
                              params={{
                                gigId: String(threadData.activeOrder.gigId),
                              }}
                              className="truncate text-xs font-bold text-[#14111D] hover:text-[#330066] hover:underline sm:text-sm"
                            >
                              #{threadData.activeOrder.orderId} ·{' '}
                              {threadData.activeOrder.gigTitle}
                            </Link>
                            <Badge
                              variant="outline"
                              className={`font-mono text-[10px] font-bold uppercase ${
                                ORDER_STAGE_BADGE[threadData.activeOrder.status]
                              }`}
                            >
                              {threadData.activeOrder.status}
                            </Badge>
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#4B3D60]">
                            <span className="font-mono font-bold text-[#330066] tabular-nums">
                              {formatRm(threadData.activeOrder.price)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {threadData.activeOrder.myRole === 'buyer'
                                ? 'You hired this student'
                                : 'Hired your service'}
                            </span>
                            {threadData.activeOrder.totalActiveCount > 1 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <Link
                                  to="/dashboard"
                                  search={{
                                    mode:
                                      threadData.activeOrder.myRole === 'buyer'
                                        ? 'buying'
                                        : 'selling',
                                    search: undefined,
                                    status: undefined,
                                  }}
                                  className="font-semibold text-[#330066] underline underline-offset-2"
                                >
                                  +{threadData.activeOrder.totalActiveCount - 1}{' '}
                                  more in Dashboard
                                </Link>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {threadData.activeOrder.myRole === 'buyer' &&
                          threadData.activeOrder.status === 'pending' && (
                            <Button
                              asChild
                              size="sm"
                              className="rounded-full px-4 text-xs font-bold"
                            >
                              <Link
                                to="/checkout/$orderId"
                                params={{
                                  orderId: String(
                                    threadData.activeOrder.orderId,
                                  ),
                                }}
                              >
                                Pay Now
                              </Link>
                            </Button>
                          )}

                        {threadData.activeOrder.myRole === 'seller' &&
                          threadData.activeOrder.status === 'paid' && (
                            <Button
                              type="button"
                              size="sm"
                              disabled={orderActionMutation.isPending}
                              onClick={() =>
                                orderActionMutation.mutate({
                                  orderId: threadData.activeOrder!.orderId,
                                  action: 'deliver',
                                })
                              }
                              className="rounded-full px-4 text-xs font-bold"
                            >
                              {orderActionMutation.isPending && (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              )}
                              Mark Delivered
                            </Button>
                          )}

                        {threadData.activeOrder.myRole === 'buyer' &&
                          threadData.activeOrder.status === 'delivered' && (
                            <Button
                              type="button"
                              size="sm"
                              disabled={orderActionMutation.isPending}
                              onClick={() =>
                                orderActionMutation.mutate({
                                  orderId: threadData.activeOrder!.orderId,
                                  action: 'complete',
                                })
                              }
                              className="rounded-full bg-[#0B5E48] px-4 text-xs font-bold text-white hover:bg-[#094D3B]"
                            >
                              {orderActionMutation.isPending && (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              )}
                              Confirm Complete
                            </Button>
                          )}

                        {((threadData.activeOrder.myRole === 'buyer' &&
                          threadData.activeOrder.status === 'paid') ||
                          (threadData.activeOrder.myRole === 'seller' &&
                            threadData.activeOrder.status !== 'paid')) && (
                          <Button
                            asChild
                            variant="outline"
                            size="sm"
                            className="rounded-full border-[#DCD3EC] bg-white px-3 text-xs font-semibold text-[#330066]"
                          >
                            <Link
                              to="/dashboard"
                              search={{
                                mode:
                                  threadData.activeOrder.myRole === 'buyer'
                                    ? 'buying'
                                    : 'selling',
                                search: undefined,
                                status: undefined,
                              }}
                            >
                              View Order
                            </Link>
                          </Button>
                        )}
                      </div>
                    </div>

                    {orderNotice && (
                      <Alert
                        className={`mt-2.5 rounded-lg py-2 ${
                          orderNotice.tone === 'success'
                            ? 'border-[#0F7B5F]/35 bg-[#F1F8F5]'
                            : 'border-rose-300 bg-rose-50'
                        }`}
                      >
                        <AlertDescription
                          className={`text-xs font-semibold ${
                            orderNotice.tone === 'success'
                              ? 'text-[#0B5E48]'
                              : 'text-rose-800'
                          }`}
                        >
                          {orderNotice.text}
                        </AlertDescription>
                        <AlertAction>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label="Dismiss order notice"
                            onClick={() => setOrderNotice(null)}
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </AlertAction>
                      </Alert>
                    )}
                  </div>
                )}

                {/* Messages Feed */}
                <div
                  ref={scrollContainerRef}
                  onScroll={handleThreadScroll}
                  aria-live="polite"
                  className="flex-1 overflow-y-auto bg-[#F6F4FA] px-4 py-5 sm:px-6"
                >
                  {showSafetyBanner && (
                    <Alert className="sticky top-0 z-20 mb-4 rounded-xl border-[#B89200]/45 bg-[#FFFBE8] px-4 py-3 text-[#330066] shadow-xs">
                      <AlertTriangle className="h-4 w-4 text-[#8A6D00]" />
                      <AlertDescription className="text-xs leading-relaxed text-[#330066]">
                        <strong>Stay safe on UiTM STEP:</strong> A message in
                        this chat mentions a link, phone number, or external
                        chat app. Keep project briefs and payment inside STEP
                        for full protection.
                      </AlertDescription>
                      <AlertAction>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          aria-label="Dismiss safety tip"
                          onClick={() =>
                            setDismissedSafetyFor((prev) => ({
                              ...prev,
                              [activePartnerId]: true,
                            }))
                          }
                        >
                          <X className="h-3.5 w-3.5 text-[#8A6D00]" />
                        </Button>
                      </AlertAction>
                    </Alert>
                  )}

                  {combinedMessages.length === 0 ? (
                    <div className="mx-auto my-12 max-w-md rounded-xl border border-[#E2DAEE] bg-white p-6 text-center">
                      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#F2EFF7] text-[#330066]">
                        <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <h3 className="font-display mt-3 text-base font-bold text-[#14111D]">
                        Start chatting with {threadData.partner.name}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#4B3D60]">
                        Verified UiTM {threadData.partner.campusShort} student.
                        Share project scope, deadlines, or campus meetup details
                        here so everything stays documented on-platform.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-5">
                      {messageGroups.map((group) => (
                        <div key={group.dateLabel} className="space-y-2.5">
                          <div className="flex justify-center">
                            <span className="rounded-full border border-[#E2DAEE] bg-white px-3 py-0.5 font-mono text-xs font-semibold text-[#65577B]">
                              {group.dateLabel}
                            </span>
                          </div>

                          {group.items.map((msg) => {
                            const isPending = msg.messageId < 0
                            return (
                              <div
                                key={msg.messageId}
                                className={`flex ${
                                  msg.isMine ? 'justify-end' : 'justify-start'
                                }`}
                              >
                                <div
                                  className={`inline-flex max-w-[82%] flex-wrap items-end gap-x-2.5 gap-y-1 rounded-2xl px-3.5 py-2 text-sm leading-snug sm:max-w-[70%] ${
                                    msg.isMine
                                      ? 'rounded-br-sm bg-[#330066] text-white'
                                      : 'rounded-bl-sm border border-[#E2DAEE] bg-white text-[#14111D]'
                                  } ${isPending ? 'opacity-75' : ''}`}
                                >
                                  <p className="min-w-0 whitespace-pre-wrap break-words">
                                    {msg.content}
                                  </p>
                                  <span
                                    className={`ml-auto inline-flex shrink-0 translate-y-0.5 items-center gap-1 font-mono text-[10px] leading-none tabular-nums ${
                                      msg.isMine
                                        ? 'text-white/75'
                                        : 'text-[#65577B]'
                                    }`}
                                  >
                                    <span>
                                      {isPending
                                        ? 'Sending...'
                                        : formatMessageTime(msg.createdAt)}
                                    </span>
                                    {msg.isMine && !isPending && (
                                      <span
                                        aria-label={
                                          msg.isRead ? 'Read' : 'Sent'
                                        }
                                        className="inline-flex items-center"
                                      >
                                        {msg.isRead ? (
                                          <CheckCheck className="h-3.5 w-3.5 text-[#FFD700]" />
                                        ) : (
                                          <Check className="h-3.5 w-3.5 text-white/75" />
                                        )}
                                      </span>
                                    )}
                                  </span>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      ))}

                      {threadData.partnerIsTyping && (
                        <div className="flex justify-start">
                          <div className="inline-flex items-center gap-1 rounded-2xl rounded-bl-sm border border-[#E2DAEE] bg-white px-3.5 py-2.5">
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 rounded-full bg-[#330066] opacity-40 animate-pulse motion-reduce:animate-none"
                            />
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 rounded-full bg-[#330066] opacity-70 animate-pulse motion-reduce:animate-none [animation-delay:150ms]"
                            />
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 rounded-full bg-[#330066] animate-pulse motion-reduce:animate-none [animation-delay:300ms]"
                            />
                            <span className="sr-only">
                              {threadData.partner.name} is typing
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Jump to latest button */}
                {showScrollJump && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={scrollToLatest}
                    aria-label="Jump to latest messages"
                    className="absolute right-5 bottom-20 z-20 rounded-full border-[#DCD3EC] bg-white px-3 text-xs font-semibold text-[#330066] shadow-md hover:border-[#330066] hover:bg-[#FAF9FC]"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                    Latest
                  </Button>
                )}

                {/* Composer */}
                <div className="border-t border-[#E5DFEF] bg-white px-4 py-3 sm:px-5">
                  {sendError && (
                    <Alert
                      variant="destructive"
                      className="mb-2.5 rounded-lg border-rose-300 bg-rose-50 py-2"
                    >
                      <AlertDescription className="text-xs font-semibold text-rose-800">
                        {sendError}
                      </AlertDescription>
                    </Alert>
                  )}

                  <form
                    onSubmit={handleComposerSubmit}
                    className="flex items-center gap-2.5"
                  >
                    <Input
                      type="text"
                      aria-label={`Message ${threadData.partner.name}`}
                      value={draft}
                      onChange={(e) => handleDraftChange(e.target.value)}
                      maxLength={2000}
                      placeholder={`Message ${threadData.partner.name}...`}
                      autoComplete="off"
                      className="h-11 flex-1 rounded-full border-[#DCD3EC] bg-[#FAF9FC] px-4 text-sm text-[#14111D] placeholder:text-[#65577B] focus-visible:bg-white"
                    />
                    <Button
                      type="submit"
                      disabled={!draft.trim()}
                      aria-label="Send message"
                      className="h-11 shrink-0 rounded-full px-5 text-sm font-bold"
                    >
                      <Send className="h-4 w-4" />
                      <span className="hidden sm:inline">Send</span>
                    </Button>
                  </form>
                </div>

                {/* Modals */}
                <SafetyWarningDialog
                  open={safetyModalOpen}
                  onOpenChange={setSafetyModalOpen}
                  onConfirmSend={() => {
                    if (pendingUnsafeText) {
                      dispatchMessage(pendingUnsafeText)
                      setPendingUnsafeText(null)
                    }
                  }}
                />

                <ReportUserDialog
                  open={reportModalOpen}
                  onOpenChange={setReportModalOpen}
                  reportedUserId={threadData.partner.userId}
                  reportedUserName={threadData.partner.name}
                  activeOrderId={threadData.activeOrder?.orderId ?? null}
                />
              </>
            ) : null}
          </section>
        </div>
      </main>
    </div>
  )
}
