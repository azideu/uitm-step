import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Landmark,
  Loader2,
  Lock,
  Wallet,
} from 'lucide-react'
import { useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Footer } from '../components/Footer'
import { Navbar } from '../components/Navbar'
import {
  formatRm,
  getTagFallbackImage,
  STEP_PAY_EWALLETS,
  STEP_PAY_FPX_BANKS,
} from '../lib/uitm'
import {
  completeSimulatedCheckout,
  getOrderForCheckout,
} from '../server/orders'

export const Route = createFileRoute('/checkout/$orderId')({
  loader: async ({ context, params }) => {
    const orderId = Number(params.orderId)
    if (!Number.isInteger(orderId) || orderId <= 0) return
    await context.queryClient.ensureQueryData({
      queryKey: ['checkout-order', orderId, context.currentUser?.userId ?? null],
      queryFn: () => getOrderForCheckout({ data: { orderId } }),
    })
  },
  component: CheckoutPage,
})

interface ReceiptState {
  referenceNumber: string
  bankName: string
  amount: number
  createdAt: string
}

function CheckoutPage() {
  const { orderId } = Route.useParams()
  const numericOrderId = Number(orderId)
  const { currentUser } = Route.useRouteContext()
  const queryClient = useQueryClient()

  const { data } = useSuspenseQuery({
    queryKey: ['checkout-order', numericOrderId, currentUser?.userId ?? null],
    queryFn: () =>
      Number.isInteger(numericOrderId) && numericOrderId > 0
        ? getOrderForCheckout({ data: { orderId: numericOrderId } })
        : Promise.resolve({
            status: 'forbidden' as const,
            error: 'Invalid order number.',
          }),
  })

  const [paymentMethod, setPaymentMethod] = useState<'fpx' | 'card' | 'wallet'>(
    'fpx',
  )
  const [fpxBank, setFpxBank] = useState<string>(STEP_PAY_FPX_BANKS[0])
  const [eWallet, setEWallet] = useState<string>(STEP_PAY_EWALLETS[0])
  const [cardLabel, setCardLabel] = useState('4242 •••• •••• 4242')
  const [cardExpiry, setCardExpiry] = useState('12/28')
  const [cardCvv, setCardCvv] = useState('123')
  const [localReceipt, setLocalReceipt] = useState<ReceiptState | null>(null)
  const [copied, setCopied] = useState(false)

  const settleMutation = useMutation({
    mutationFn: () =>
      completeSimulatedCheckout({
        data: {
          orderId: numericOrderId,
          paymentMethod,
          fpxBank,
          eWallet,
        },
      }),
    onSuccess: (res) => {
      if (res.ok) {
        setLocalReceipt({
          referenceNumber: res.referenceNumber,
          bankName: res.bankName,
          amount: res.amount,
          createdAt: res.createdAt,
        })
        void queryClient.invalidateQueries({ queryKey: ['dashboard-data'] })
        void queryClient.invalidateQueries({
          queryKey: ['checkout-order', numericOrderId],
        })
      }
    },
  })

  if (!currentUser || data.status === 'unauthenticated') {
    return (
      <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
        <Navbar currentUser={currentUser} />
        <main className="mx-auto w-full max-w-xl flex-1 px-4 py-16">
          <Card className="border border-[#DCD3EC] p-4 ring-0">
            <CardContent className="p-4">
              <h1 className="font-display text-2xl font-bold text-[#330066]">
                Sign in to complete checkout
              </h1>
              <p className="mt-2 text-sm text-[#4B3D60]">
                Checkout is limited to the verified UiTM student who placed this
                order.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild className="rounded-full px-5 font-bold">
                  <Link to="/login">Sign In</Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="rounded-full border-[#DCD3EC] bg-white px-5 font-bold text-[#330066] hover:border-[#330066] hover:bg-[#F2EFF7] hover:text-[#330066]"
                >
                  <Link
                    to="/marketplace"
                    search={{ search: '', campus: undefined, tag: '', page: 1 }}
                  >
                    Back to Marketplace
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    )
  }

  if (data.status === 'forbidden') {
    return (
      <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
        <Navbar currentUser={currentUser} />
        <main className="mx-auto w-full max-w-xl flex-1 px-4 py-16">
          <Card className="border border-[#DCD3EC] p-4 ring-0">
            <CardContent className="p-4">
              <h1 className="font-display text-2xl font-bold text-[#330066]">
                Checkout unavailable
              </h1>
              <p className="mt-2 text-sm text-[#4B3D60]">{data.error}</p>
              <div className="mt-6">
                <Button asChild className="rounded-full px-5 font-bold">
                  <Link
                    to="/dashboard"
                    search={{ mode: 'buying', search: undefined, status: undefined }}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Return to Buying Dashboard
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    )
  }

  const { order } = data
  const activeReceipt = localReceipt ?? order.transaction

  if (order.orderStatus === 'cancelled') {
    return (
      <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
        <Navbar currentUser={currentUser} />
        <main className="mx-auto w-full max-w-xl flex-1 px-4 py-16">
          <Card className="border border-[#DCD3EC] p-4 ring-0">
            <CardContent className="p-4">
              <h1 className="font-display text-2xl font-bold text-[#330066]">
                Order #{order.orderId} was cancelled
              </h1>
              <p className="mt-2 text-sm text-[#4B3D60]">
                Cancelled orders cannot be paid. You can return to the gig page to
                create a new order anytime.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild className="rounded-full px-5 font-bold">
                  <Link to="/gigs/$gigId" params={{ gigId: String(order.gigId) }}>
                    View Listing
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="rounded-full border-[#DCD3EC] bg-white px-5 font-bold text-[#330066] hover:border-[#330066] hover:bg-[#F2EFF7] hover:text-[#330066]"
                >
                  <Link
                    to="/dashboard"
                    search={{ mode: 'buying', search: undefined, status: undefined }}
                  >
                    Buying Dashboard
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    )
  }

  const isSettled = Boolean(activeReceipt) || order.orderStatus !== 'pending'
  const coverSrc =
    order.gigImageUrl || getTagFallbackImage(order.gigCategory, order.gigId)

  async function copyRef(ref: string) {
    try {
      await navigator.clipboard.writeText(ref)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="pinboard-surface flex min-h-screen flex-col text-[#14111D]">
      <Navbar currentUser={currentUser} />

      <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-8 sm:px-6 lg:px-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              to="/dashboard"
              search={{ mode: 'buying', search: undefined, status: undefined }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4B3D60] hover:text-[#330066]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Buying Workspace
            </Link>
            <h1 className="font-display mt-2 text-3xl font-bold tracking-tight text-[#330066]">
              {isSettled ? 'STEP-Pay Receipt' : `Checkout · Order #${order.orderId}`}
            </h1>
          </div>

          <Badge
            variant="outline"
            className="h-7 gap-1.5 border-[#DCD3EC] bg-white px-3 font-mono text-xs font-bold text-[#330066]"
          >
            <Lock className="h-3.5 w-3.5 text-[#330066]" />
            STEP-Pay Sandbox
          </Badge>
        </div>

        <Alert className="mb-6 rounded-xl border-[#B89200]/40 bg-[#FFFBE8] px-4 py-3 text-[#330066]">
          <AlertDescription className="text-xs font-semibold text-[#330066]">
            <span>
              <strong>Pilot simulation mode:</strong> Completing checkout marks
              your order as <span className="font-mono font-bold">paid</span> and
              issues a <span className="font-mono font-bold">STEP-TXN-*</span>{' '}
              receipt without charging a real bank account or card.
            </span>
          </AlertDescription>
        </Alert>

        {isSettled ? (
          <Card className="mx-auto max-w-2xl gap-0 border border-[#0F7B5F]/30 p-6 shadow-[0_12px_26px_-10px_rgba(27,17,43,0.1)] ring-0 sm:p-8">
            <div className="flex items-start gap-3 pb-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F1F8F5] text-[#0B5E48]">
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-2xl font-bold text-[#0B5E48]">
                  Payment Recorded · Order #{order.orderId}
                </h2>
                <p className="mt-1 text-sm text-[#4B3D60]">
                  {order.sellerName} ({order.sellerCampusShort}) can now start
                  fulfillment and mark the order delivered when ready.
                </p>
              </div>
            </div>

            <Separator className="bg-[#E5DFEF]" />

            <dl className="mt-6 space-y-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-[#E2DAEE] pb-3">
                <dt className="text-[#4B3D60]">Transaction Reference</dt>
                <dd className="flex items-center gap-2">
                  <Badge
                    variant="outline"
                    className="rounded-md border-[#DCD3EC] bg-[#F2EFF7] px-2.5 py-1 font-mono text-xs font-bold text-[#330066]"
                  >
                    {activeReceipt?.referenceNumber ?? 'RECORDED'}
                  </Badge>
                  {activeReceipt?.referenceNumber && (
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      title={copied ? 'Copied!' : 'Copy reference'}
                      onClick={() => void copyRef(activeReceipt.referenceNumber)}
                      className="rounded-md border-[#DCD3EC] bg-white px-2.5 text-xs font-semibold text-[#330066] hover:border-[#330066] hover:bg-[#F2EFF7] hover:text-[#330066]"
                    >
                      {copied ? (
                        <Check className="h-3.5 w-3.5 text-[#0B5E48]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copied ? 'Copied' : 'Copy'}
                    </Button>
                  )}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#4B3D60]">Service</dt>
                <dd className="font-semibold text-[#14111D]">{order.gigTitle}</dd>
              </div>

              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#4B3D60]">Payment Channel</dt>
                <dd className="font-medium text-[#1B112B]">
                  {activeReceipt?.bankName ?? 'STEP-Pay'}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#4B3D60]">Timestamp</dt>
                <dd className="font-mono text-xs text-[#4B3D60] tabular-nums">
                  {new Date(
                    activeReceipt?.createdAt ?? order.createdAt,
                  ).toLocaleString('en-MY', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-dashed border-[#D7CDE6] pt-3">
                <dt className="font-semibold text-[#14111D]">Total Settled</dt>
                <dd className="font-mono text-xl font-bold text-[#330066] tabular-nums">
                  {formatRm(activeReceipt?.amount ?? order.price)}
                </dd>
              </div>
            </dl>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild className="rounded-full px-5 font-bold">
                <Link
                  to="/dashboard"
                  search={{ mode: 'buying', search: undefined, status: undefined }}
                >
                  View Order in Dashboard
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="rounded-full border-[#DCD3EC] bg-white px-5 font-bold text-[#330066] hover:border-[#330066] hover:bg-[#F2EFF7] hover:text-[#330066]"
              >
                <Link
                  to="/marketplace"
                  search={{ search: '', campus: undefined, tag: '', page: 1 }}
                >
                  Browse Marketplace
                </Link>
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="order-2 space-y-6 lg:order-1 lg:col-span-8">
              <Card className="gap-0 border border-[#DCD3EC] p-6 ring-0">
                <h2 className="text-base font-bold text-[#330066]">
                  1. Verified Student Buyer
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label
                      htmlFor="checkout-buyer-email"
                      className="mb-1.5 text-xs font-semibold text-[#4B3D60]"
                    >
                      UiTM Student Email
                    </Label>
                    <Input
                      id="checkout-buyer-email"
                      type="text"
                      readOnly
                      value={order.buyerEmail}
                      className="h-9 bg-[#F2EFF7] px-3 font-mono text-xs text-[#330066]"
                    />
                  </div>
                  <div>
                    <Label
                      htmlFor="checkout-buyer-campus"
                      className="mb-1.5 text-xs font-semibold text-[#4B3D60]"
                    >
                      Campus & Student ID
                    </Label>
                    <Input
                      id="checkout-buyer-campus"
                      type="text"
                      readOnly
                      value={`${order.buyerCampusShort} · ${order.buyerStudentId}`}
                      className="h-9 bg-[#F2EFF7] px-3 font-mono text-xs text-[#330066]"
                    />
                  </div>
                </div>
              </Card>

              <Card className="gap-0 border border-[#DCD3EC] p-6 ring-0">
                <h2 className="text-base font-bold text-[#330066]">
                  2. Choose Simulated Payment Method
                </h2>

                <Tabs
                  value={paymentMethod}
                  onValueChange={(val) =>
                    setPaymentMethod(val as 'fpx' | 'card' | 'wallet')
                  }
                  className="mt-4"
                >
                  <TabsList className="grid h-auto w-full grid-cols-1 gap-2 rounded-lg border border-[#E2DAEE] bg-[#F2EFF7] p-1 sm:grid-cols-3">
                    <TabsTrigger
                      value="fpx"
                      className="justify-start gap-2 rounded-md px-3.5 py-2.5 text-xs font-semibold text-[#4B3D60] data-active:bg-[#330066] data-active:text-white"
                    >
                      <Landmark className="h-4 w-4 shrink-0" />
                      FPX Online Banking
                    </TabsTrigger>
                    <TabsTrigger
                      value="wallet"
                      className="justify-start gap-2 rounded-md px-3.5 py-2.5 text-xs font-semibold text-[#4B3D60] data-active:bg-[#330066] data-active:text-white"
                    >
                      <Wallet className="h-4 w-4 shrink-0" />
                      Malaysian E-Wallet
                    </TabsTrigger>
                    <TabsTrigger
                      value="card"
                      className="justify-start gap-2 rounded-md px-3.5 py-2.5 text-xs font-semibold text-[#4B3D60] data-active:bg-[#330066] data-active:text-white"
                    >
                      <CreditCard className="h-4 w-4 shrink-0" />
                      Debit / Credit Card
                    </TabsTrigger>
                  </TabsList>
                </Tabs>

                {paymentMethod === 'fpx' && (
                  <div className="mt-5 rounded-lg border border-[#E2DAEE] bg-[#FAF9FC] p-4">
                    <Label
                      htmlFor="fpx-bank"
                      className="mb-1.5 text-xs font-bold text-[#1B112B]"
                    >
                      Select FPX Bank
                    </Label>
                    <Select value={fpxBank} onValueChange={setFpxBank}>
                      <SelectTrigger
                        id="fpx-bank"
                        aria-label="Select FPX Bank"
                        className="h-10 w-full bg-white px-3 text-sm text-[#14111D]"
                      >
                        <SelectValue placeholder="Select FPX Bank" />
                      </SelectTrigger>
                      <SelectContent>
                        {STEP_PAY_FPX_BANKS.map((bank) => (
                          <SelectItem key={bank} value={bank}>
                            {bank}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {paymentMethod === 'wallet' && (
                  <div className="mt-5 rounded-lg border border-[#E2DAEE] bg-[#FAF9FC] p-4">
                    <span className="block text-xs font-bold text-[#1B112B]">
                      Select E-Wallet Provider
                    </span>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {STEP_PAY_EWALLETS.map((wallet) => {
                        const selected = eWallet === wallet
                        return (
                          <button
                            key={wallet}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => setEWallet(wallet)}
                            className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                              selected
                                ? 'border-[#330066] bg-[#330066] text-white'
                                : 'border-[#E2DAEE] bg-white text-[#1B112B] hover:border-[#330066] hover:text-[#330066]'
                            }`}
                          >
                            {wallet}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                {paymentMethod === 'card' && (
                  <div className="mt-5 grid gap-4 rounded-lg border border-[#E2DAEE] bg-[#FAF9FC] p-4 sm:grid-cols-3">
                    <div className="sm:col-span-3">
                      <Label
                        htmlFor="test-card-number"
                        className="mb-1.5 text-xs font-bold text-[#1B112B]"
                      >
                        Simulated Test Card Number (Not Charged)
                      </Label>
                      <Input
                        id="test-card-number"
                        type="text"
                        value={cardLabel}
                        onChange={(e) => setCardLabel(e.target.value)}
                        className="h-9 bg-white px-3 font-mono text-sm text-[#14111D]"
                      />
                    </div>
                    <div>
                      <Label
                        htmlFor="test-card-exp"
                        className="mb-1.5 text-xs font-bold text-[#1B112B]"
                      >
                        Expiry
                      </Label>
                      <Input
                        id="test-card-exp"
                        type="text"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        className="h-9 bg-white px-3 font-mono text-sm text-[#14111D]"
                      />
                    </div>
                    <div>
                      <Label
                        htmlFor="test-card-cvv"
                        className="mb-1.5 text-xs font-bold text-[#1B112B]"
                      >
                        CVV
                      </Label>
                      <Input
                        id="test-card-cvv"
                        type="text"
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        className="h-9 bg-white px-3 font-mono text-sm text-[#14111D]"
                      />
                    </div>
                  </div>
                )}

                {settleMutation.data && !settleMutation.data.ok && (
                  <Alert
                    variant="destructive"
                    className="mt-4 rounded-xl border-rose-300 bg-rose-50"
                  >
                    <AlertDescription className="text-xs font-semibold text-rose-800">
                      {settleMutation.data.error}
                    </AlertDescription>
                  </Alert>
                )}

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5DFEF] pt-5">
                  <Link
                    to="/dashboard"
                    search={{ mode: 'buying', search: undefined, status: undefined }}
                    className="text-xs font-semibold text-[#4B3D60] hover:text-[#330066] hover:underline"
                  >
                    Hold order as pending & return to Dashboard
                  </Link>
                  <Button
                    type="button"
                    size="lg"
                    disabled={settleMutation.isPending}
                    onClick={() => settleMutation.mutate()}
                    className="h-10 rounded-full px-6 text-sm font-bold"
                  >
                    {settleMutation.isPending && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    {settleMutation.isPending
                      ? 'Issuing STEP-TXN Receipt...'
                      : `Pay ${formatRm(order.price)}`}
                  </Button>
                </div>
              </Card>
            </div>

            <aside className="order-1 lg:order-2 lg:col-span-4">
              <Card className="sticky top-24 gap-0 border border-[#DCD3EC] p-6 ring-0">
                <h2 className="text-sm font-bold text-[#330066]">
                  Order Summary
                </h2>

                <div className="mt-4 flex items-start gap-3">
                  <img
                    src={coverSrc}
                    alt={order.gigTitle}
                    className="h-16 w-20 shrink-0 rounded-lg border border-[#E5DFEF] object-cover"
                  />
                  <div className="min-w-0">
                    <Link
                      to="/gigs/$gigId"
                      params={{ gigId: String(order.gigId) }}
                      className="line-clamp-2 text-sm font-bold text-[#14111D] hover:text-[#330066] hover:underline"
                    >
                      {order.gigTitle}
                    </Link>
                    <p className="mt-1 text-xs text-[#4B3D60]">
                      {order.sellerName} · {order.sellerCampusShort} (
                      {order.sellerCampusCode})
                    </p>
                  </div>
                </div>

                <dl className="mt-5 space-y-2.5 border-t border-dashed border-[#D7CDE6] pt-4 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-[#4B3D60]">Order ID</dt>
                    <dd className="font-mono font-bold text-[#14111D] tabular-nums">
                      #{order.orderId}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#4B3D60]">Current Stage</dt>
                    <dd className="font-mono font-bold uppercase text-[#8A6D00]">
                      {order.orderStatus}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#4B3D60]">Platform Fee</dt>
                    <dd className="font-mono font-semibold text-[#14111D] tabular-nums">
                      RM 0.00
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between border-t border-[#E5DFEF] pt-3">
                    <dt className="text-sm font-bold text-[#14111D]">Total</dt>
                    <dd className="font-mono text-2xl font-bold text-[#330066] tabular-nums">
                      {formatRm(order.price)}
                    </dd>
                  </div>
                </dl>

                <div className="mt-5 rounded-lg border border-[#E2DAEE] bg-[#FAF9FC] px-3 py-3">
                  <ol className="grid grid-cols-4 gap-2 text-center">
                    {['Pending', 'Paid', 'Delivered', 'Complete'].map(
                      (label, idx) => (
                        <li key={label} className="flex flex-col items-center gap-1">
                          <span
                            className={`flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs font-bold ${
                              idx === 0
                                ? 'bg-[#330066] text-white'
                                : 'bg-[#DCD3EC] text-[#4B3D60]'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <span
                            className={`font-mono text-xs font-semibold ${
                              idx === 0 ? 'text-[#330066]' : 'text-[#65577B]'
                            }`}
                          >
                            {label}
                          </span>
                        </li>
                      ),
                    )}
                  </ol>
                </div>
              </Card>
            </aside>
          </div>
        )}
      </main>

      <Footer />
    </div>
  )
}
