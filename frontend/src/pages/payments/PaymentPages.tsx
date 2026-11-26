import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AlertCircle, CheckCircle2, ChevronDown, Clock3, WifiOff } from 'lucide-react'
import { PageHeader } from '@/components/common'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  useCreatePaymentOrderMutation,
  useGetPaymentHistoryQuery,
  useVerifyPaymentMutation,
  type PaymentOrder,
  type PaymentRecord,
} from '@/features/payments/paymentApi'
import { useSocket } from '@/providers/socketHooks'
import { formatINR } from '@/lib/utils'

type CheckoutOptions = {
  key: string
  amount: number
  currency: string
  name: string
  description: string
  order_id: string
  handler: (response: {
    razorpay_order_id: string
    razorpay_payment_id: string
    razorpay_signature: string
  }) => void
  modal: { ondismiss: () => void }
  theme?: { color: string }
}

declare global {
  interface Window {
    Razorpay?: new (options: CheckoutOptions) => { open: () => void }
  }
}

let checkoutScript: Promise<void> | undefined
function loadCheckout() {
  if (window.Razorpay) return Promise.resolve()
  if (!checkoutScript) {
    checkoutScript = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.async = true
      script.onload = () => resolve()
      script.onerror = () => {
        checkoutScript = undefined
        reject(new Error('Razorpay Checkout could not be loaded.'))
      }
      document.head.appendChild(script)
    })
  }
  return checkoutScript
}

function useOnlineStatus() {
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  return online
}

const terminalPaymentStatuses = ['held', 'released', 'refunded', 'failed']
const submissionIdOf = (payment: PaymentRecord) =>
  typeof payment.submission === 'string' ? payment.submission : payment.submission?._id

export function PaymentCheckoutPanel({
  submissionId,
}: {
  submissionId: string
}) {
  const online = useOnlineStatus()
  const socket = useSocket()
  const [createOrder, orderState] = useCreatePaymentOrderMutation()
  const [verifyPayment] = useVerifyPaymentMutation()
  const [stopPolling, setStopPolling] = useState(false)
  const { data: payments = [], refetch: refreshHistory } = useGetPaymentHistoryQuery(undefined, {
    pollingInterval: stopPolling ? 0 : 2500,
    skipPollingIfUnfocused: true,
  })
  const [order, setOrder] = useState<PaymentOrder | null>(null)
  const [checkoutState, setCheckoutState] = useState<'idle' | 'processing' | 'failed' | 'cancelled'>('idle')
  const [isOpening, setIsOpening] = useState(false)
  const [verifierAssigned, setVerifierAssigned] = useState(false)
  const payment = payments.find((item) => submissionIdOf(item) === submissionId)
  useEffect(() => {
    if (payment && terminalPaymentStatuses.includes(payment.status)) setStopPolling(true)
  }, [payment])

  useEffect(() => {
    if (!socket) return
    const onAssigned = () => setVerifierAssigned(true)
    socket.on('review:assigned', onAssigned)
    return () => {
      socket.off('review:assigned', onAssigned)
    }
  }, [socket])

  useEffect(() => {
    if (payment?.status === 'failed' || checkoutState === 'failed') return
    if (['held', 'released'].includes(payment?.status || '')) setCheckoutState('processing')
  }, [payment?.status, checkoutState])

  const startCheckout = async () => {
    if (isOpening || orderState.isLoading || !online) return
    setIsOpening(true)
    setCheckoutState('idle')
    try {
      const prepared = await createOrder({ submissionId }).unwrap()
      setOrder(prepared)
    } catch {
      setCheckoutState('failed')
    } finally {
      setIsOpening(false)
    }
  }

  const launchCheckout = async () => {
    if (!order || isOpening || !online) return
    setIsOpening(true)
    try {
      await loadCheckout()
      if (!window.Razorpay) throw new Error('Razorpay Checkout is unavailable.')
      const checkout = new window.Razorpay({
        key: order.razorpayOrder.key,
        amount: order.razorpayOrder.amount,
        currency: order.razorpayOrder.currency,
        name: 'Skill Verification',
        description: 'Independent review fee',
        order_id: order.razorpayOrder.id,
        theme: { color: '#16795b' },
        handler: async (response) => {
          setCheckoutState('processing')
          try {
            await verifyPayment(response).unwrap()
          } catch {
            // Polling recovers when the webhook has recorded a successful payment.
          }
          await refreshHistory()
        },
        modal: {
          ondismiss: () => {
            setCheckoutState((current) => current === 'processing' ? current : 'cancelled')
            setIsOpening(false)
          },
        },
      })
      checkout.open()
      setIsOpening(false)
    } catch {
      setCheckoutState('failed')
      setIsOpening(false)
    }
  }

  const breakdown = order?.payment.breakdown || payment?.breakdown
  const totalPaise = order?.payment.amountPaise || payment?.amountPaise || 0
  const settled = ['held', 'released'].includes(payment?.status || '')
  const failed = payment?.status === 'failed' || checkoutState === 'failed'
  const processing = checkoutState === 'processing' || payment?.status === 'paid'

  return (
    <Card>
      <CardContent className="space-y-5 p-5">
        {!online && (
          <div role="status" className="flex items-center gap-2 border-l-2 border-amber-500 bg-amber-50 p-3 text-sm text-amber-950 dark:bg-amber-950/20 dark:text-amber-100">
            <WifiOff className="size-4 shrink-0" />
            You are offline. Reconnect to prepare or verify your payment.
          </div>
        )}
        <div>
          <h2 className="text-lg font-semibold">Review payment</h2>
          <p className="mt-1 text-sm text-muted">Your payment is held in escrow until the review is complete.</p>
        </div>
        {breakdown ? (
          <div className="space-y-2 text-sm">
            <MoneyRow label="Review fee" value={formatINR(breakdown.fee)} />
            <MoneyRow label="GST (included in platform fee)" value={formatINR(breakdown.gst)} />
            <MoneyRow label="Platform fee (included in review fee)" value={formatINR(breakdown.platformCut)} />
            <MoneyRow label="Verifier share" value={formatINR(breakdown.verifierPay)} />
            <div className="flex justify-between border-t pt-3 text-base font-semibold">
              <span>Total charged</span>
              <span>{formatINR(totalPaise)}</span>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted">Prepare checkout to load the server-calculated fee breakdown.</p>
        )}

        {settled ? (
          <div role="status" className="border-l-2 border-emerald-600 bg-emerald-50 p-3 dark:bg-emerald-950/20">
            <p className="flex items-center gap-2 font-medium text-emerald-800 dark:text-emerald-200">
              <CheckCircle2 className="size-4" /> Payment secured in escrow
            </p>
            <p className="mt-1 text-sm text-muted">
              {verifierAssigned ? 'A verifier has been assigned and your review is underway.' : 'Verifier is being assigned.'}
            </p>
          </div>
        ) : processing ? (
          <div role="status" className="flex items-center gap-2 border-l-2 border-primary bg-surface-muted p-3 text-sm">
            <Clock3 className="size-4 animate-pulse" /> Payment processing. We are confirming it securely.
          </div>
        ) : failed ? (
          <div role="alert" className="border-l-2 border-destructive bg-surface-muted p-3 text-sm">
            <p className="flex items-center gap-2 font-medium"><AlertCircle className="size-4" /> Payment failed</p>
            <p className="mt-1 text-muted">No successful payment has been confirmed. You can safely retry.</p>
          </div>
        ) : checkoutState === 'cancelled' ? (
          <p role="status" className="text-sm text-muted">Checkout was closed. No payment was confirmed.</p>
        ) : null}

        {!settled && !processing && (
          <div className="flex flex-wrap gap-2">
            {!order ? (
              <Button onClick={() => void startCheckout()} disabled={!online || isOpening || orderState.isLoading}>
                {orderState.isLoading || isOpening ? 'Preparing…' : failed ? 'Retry payment' : 'Review charges'}
              </Button>
            ) : (
              <Button onClick={() => void launchCheckout()} disabled={!online || isOpening}>
                {isOpening ? 'Opening checkout…' : failed ? 'Retry payment' : 'Pay with Razorpay'}
              </Button>
            )}
            {order && checkoutState === 'cancelled' && (
              <Button variant="outline" onClick={() => void launchCheckout()} disabled={!online || isOpening}>
                Retry checkout
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function MoneyRow({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between gap-4"><span className="text-muted">{label}</span><span className="text-right font-medium">{value}</span></div>
}

const statusStyles: Record<string, string> = {
  created: 'bg-amber-100 text-amber-900',
  paid: 'bg-sky-100 text-sky-900',
  held: 'bg-teal-100 text-teal-900',
  released: 'bg-emerald-100 text-emerald-900',
  refunded: 'bg-slate-200 text-slate-800',
  failed: 'bg-rose-100 text-rose-900',
}

function StatusChip({ status }: { status: string }) {
  return <span className={`inline-flex rounded-md px-2 py-1 text-xs font-semibold capitalize ${statusStyles[status] || 'bg-surface-muted text-foreground'}`}>{status}</span>
}

function PaymentBreakdown({ payment }: { payment: PaymentRecord }) {
  return (
    <div className="grid gap-6 border-t bg-surface-muted/50 px-4 py-4 md:grid-cols-[1fr_1fr]">
      <div className="space-y-2 text-sm">
        <MoneyRow label="Review fee" value={formatINR(payment.breakdown.fee)} />
        <MoneyRow label="GST (included in platform fee)" value={formatINR(payment.breakdown.gst)} />
        <MoneyRow label="Platform fee" value={formatINR(payment.breakdown.platformCut)} />
        <MoneyRow label="Verifier share" value={formatINR(payment.breakdown.verifierPay)} />
        <MoneyRow label="Total charged" value={formatINR(payment.amountPaise)} />
      </div>
      <div>
        <h3 className="mb-2 text-sm font-semibold">Money timeline</h3>
        <ol className="space-y-3">
          {payment.timeline.map((item, index) => (
            <li className="flex gap-3 text-sm" key={`${item.status}:${item.at}:${index}`}>
              <span className="mt-1 size-2 shrink-0 rounded-full bg-primary" />
              <span><b className="capitalize">{item.status.replaceAll('_', ' ')}</b><span className="ml-2 text-xs text-muted">{new Date(item.at).toLocaleString()}</span><span className="mt-1 block text-muted">{item.note}</span></span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}

export function LearnerPaymentsPage() {
  const [searchParams] = useSearchParams()
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [expanded, setExpanded] = useState<string | null>(null)
  const { data: payments = [], isLoading } = useGetPaymentHistoryQuery()
  const targetSubmission = searchParams.get('submissionId')
  const filtered = useMemo(() => payments.filter((payment) => {
    const date = payment.createdAt.slice(0, 10)
    return (!fromDate || date >= fromDate) && (!toDate || date <= toDate)
  }), [payments, fromDate, toDate])

  return (
    <div className="space-y-6">
      <PageHeader title="Payments" description="Review charges, escrow status, and the full movement of your money." />
      {targetSubmission && <PaymentCheckoutPanel submissionId={targetSubmission} />}
      <Card>
        <CardContent className="p-0">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b p-4">
            <h2 className="font-semibold">Payment history</h2>
            <div className="flex flex-wrap gap-3">
              <label className="text-xs text-muted">From<input className="mt-1 block h-9 rounded-md border bg-surface px-2 text-sm text-foreground" type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} /></label>
              <label className="text-xs text-muted">To<input className="mt-1 block h-9 rounded-md border bg-surface px-2 text-sm text-foreground" type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} /></label>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-surface-muted text-xs uppercase text-muted"><tr><th className="px-4 py-3">Review</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Date</th><th className="px-4 py-3"><span className="sr-only">Details</span></th></tr></thead>
              <tbody>
                {filtered.map((payment) => {
                  const title = typeof payment.challenge === 'string' ? 'Skill review' : payment.challenge?.title || 'Skill review'
                  const isExpanded = expanded === payment._id
                  return <PaymentTableRow key={payment._id} payment={payment} title={title} isExpanded={isExpanded} onToggle={() => setExpanded(isExpanded ? null : payment._id)} />
                })}
                {!isLoading && filtered.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-muted">No payments found for this date range.</td></tr>}
                {isLoading && <tr><td colSpan={5} className="px-4 py-10 text-center text-muted">Loading payments…</td></tr>}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function PaymentTableRow({ payment, title, isExpanded, onToggle }: { payment: PaymentRecord; title: string; isExpanded: boolean; onToggle: () => void }) {
  return <>
    <tr className="border-t hover:bg-surface-muted/40">
      <td className="px-4 py-3 font-medium">{title}</td>
      <td className="px-4 py-3"><StatusChip status={payment.status} /></td>
      <td className="px-4 py-3 tabular-nums">{formatINR(payment.amountPaise)}</td>
      <td className="px-4 py-3 text-muted">{new Date(payment.createdAt).toLocaleDateString()}</td>
      <td className="px-4 py-3 text-right"><Button variant="ghost" size="icon" aria-label={isExpanded ? 'Hide payment details' : 'Show payment details'} onClick={onToggle}><ChevronDown className={`size-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} /></Button></td>
    </tr>
    {isExpanded && <tr><td colSpan={5} className="p-0"><PaymentBreakdown payment={payment} /></td></tr>}
  </>
}

export function VerifierEarningsPage() {
  const { data: payments = [], isLoading } = useGetPaymentHistoryQuery()
  const pending = payments.filter((payment) => ['held', 'paid'].includes(payment.status)).reduce((sum, payment) => sum + payment.verifierSharePaise, 0)
  const paid = payments.filter((payment) => payment.status === 'released').reduce((sum, payment) => sum + payment.verifierSharePaise, 0)
  const lifetime = payments.filter((payment) => ['held', 'paid', 'released'].includes(payment.status)).reduce((sum, payment) => sum + payment.verifierSharePaise, 0)

  return (
    <div className="space-y-6">
      <PageHeader title="Earnings" description="Track escrowed review earnings and completed payouts." />
      <div className="grid gap-3 sm:grid-cols-3">
        {[['Pending', pending], ['Paid', paid], ['Lifetime', lifetime]].map(([label, amount]) => (
          <Card key={label}><CardContent className="p-5"><p className="text-sm text-muted">{label}</p><p className="mt-2 text-2xl font-semibold tabular-nums">{formatINR(Number(amount))}</p></CardContent></Card>
        ))}
      </div>
      <Card><CardContent className="p-0">
        <div className="border-b p-4 font-semibold">Earnings history</div>
        <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm">
          <thead className="bg-surface-muted text-xs uppercase text-muted"><tr><th className="px-4 py-3">Review</th><th className="px-4 py-3">Payout status</th><th className="px-4 py-3">Your share</th><th className="px-4 py-3">Date</th></tr></thead>
          <tbody>{payments.map((payment) => {
            const title = typeof payment.challenge === 'string' ? 'Skill review' : payment.challenge?.title || 'Skill review'
            return <tr className="border-t" key={payment._id}><td className="px-4 py-3 font-medium">{title}</td><td className="px-4 py-3"><StatusChip status={payment.status} /></td><td className="px-4 py-3 tabular-nums">{formatINR(payment.verifierSharePaise)}</td><td className="px-4 py-3 text-muted">{new Date(payment.updatedAt).toLocaleDateString()}</td></tr>
          })}
          {!isLoading && payments.length === 0 && <tr><td colSpan={4} className="px-4 py-10 text-center text-muted">No earnings yet.</td></tr>}
          {isLoading && <tr><td colSpan={4} className="px-4 py-10 text-center text-muted">Loading earnings…</td></tr>}
          </tbody></table></div>
      </CardContent></Card>
    </div>
  )
}