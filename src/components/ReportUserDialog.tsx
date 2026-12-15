import { useMutation } from '@tanstack/react-query'
import { CheckCircle2, Flag, Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { type ReportReason, submitUserReport } from '../server/chat'

export const REPORT_REASONS: ReadonlyArray<{
  value: ReportReason
  label: string
}> = [
  { value: 'scam', label: 'Suspected scam or off-platform payment' },
  { value: 'fake_payment_proof', label: 'Fake payment proof' },
  { value: 'non_delivery', label: 'Non-delivery of agreed work' },
  { value: 'harassment', label: 'Harassment or abusive language' },
  { value: 'inappropriate_content', label: 'Inappropriate content' },
  { value: 'other', label: 'Other trust & safety concern' },
]

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  scam: 'Suspected scam or off-platform payment',
  fake_payment_proof: 'Fake payment proof',
  non_delivery: 'Non-delivery of agreed work',
  harassment: 'Harassment or abusive language',
  inappropriate_content: 'Inappropriate content',
  other: 'Other trust & safety concern',
}

export function ReportUserDialog({
  open,
  onOpenChange,
  reportedUserId,
  reportedUserName,
  activeOrderId,
  onSubmitted,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  reportedUserId: number
  reportedUserName: string
  activeOrderId?: number | null
  onSubmitted?: () => void
}) {
  const [reason, setReason] = useState<ReportReason>('scam')
  const [details, setDetails] = useState('')
  const [validationError, setValidationError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)

  useEffect(() => {
    if (open) {
      setValidationError(null)
      setSubmitted(false)
    }
  }, [open, reportedUserId])

  const reportMutation = useMutation({
    mutationFn: () => {
      const prefix = activeOrderId ? `[Order #${activeOrderId}] ` : ''
      return submitUserReport({
        data: {
          reportedId: reportedUserId,
          reason,
          details: `${prefix}${details.trim()}`.slice(0, 1000),
        },
      })
    },
    onSuccess: (res) => {
      if (res.ok) {
        setSubmitted(true)
        setDetails('')
        onSubmitted?.()
      }
    },
  })

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (details.trim().length < 10) {
      setValidationError('Please describe the issue in at least 10 characters.')
      return
    }
    setValidationError(null)
    reportMutation.mutate()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md border border-[#DCD3EC] bg-white p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display text-lg font-bold text-[#14111D]">
            <Flag className="h-4 w-4 text-[#BE123C]" aria-hidden="true" />
            Report {reportedUserName}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-[#4B3D60]">
            Reports are reviewed privately by UiTM STEP moderators. False
            reports may affect your account standing.
          </DialogDescription>
        </DialogHeader>

        {submitted ? (
          <div className="space-y-4 py-2">
            <Alert className="rounded-xl border-[#0F7B5F]/35 bg-[#F1F8F5]">
              <CheckCircle2 className="h-4 w-4 text-[#0B5E48]" />
              <AlertDescription className="text-xs font-semibold text-[#0B5E48]">
                Report submitted. Moderators will review this case and you can
                track its status from your Profile page.
              </AlertDescription>
            </Alert>
            <DialogFooter>
              <Button
                type="button"
                onClick={() => onOpenChange(false)}
                className="w-full rounded-full font-bold"
              >
                Done
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label
                htmlFor="report-reason"
                className="mb-1.5 text-xs font-bold text-[#1B112B]"
              >
                Reason
              </Label>
              <Select
                value={reason}
                onValueChange={(val) => setReason(val as ReportReason)}
              >
                <SelectTrigger
                  id="report-reason"
                  className="h-10 w-full bg-[#FAF9FC] px-3 text-sm text-[#14111D]"
                >
                  <SelectValue placeholder="Choose a reason" />
                </SelectTrigger>
                <SelectContent>
                  {REPORT_REASONS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <Label
                  htmlFor="report-details"
                  className="text-xs font-bold text-[#1B112B]"
                >
                  Details
                </Label>
                <span className="font-mono text-xs text-[#65577B] tabular-nums">
                  {details.trim().length}/1000
                </span>
              </div>
              <Textarea
                id="report-details"
                rows={4}
                maxLength={1000}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Share dates, what happened, or any relevant order details..."
                className="bg-[#FAF9FC] p-3 text-sm text-[#14111D]"
              />
            </div>

            {(validationError ||
              (reportMutation.data && !reportMutation.data.ok)) && (
              <Alert
                variant="destructive"
                className="rounded-xl border-rose-300 bg-rose-50"
              >
                <AlertDescription className="text-xs font-semibold text-rose-800">
                  {validationError ||
                    (reportMutation.data && !reportMutation.data.ok
                      ? reportMutation.data.error
                      : '')}
                </AlertDescription>
              </Alert>
            )}

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="rounded-full border-[#DCD3EC] bg-white font-semibold text-[#4B3D60]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={reportMutation.isPending}
                className="rounded-full bg-[#BE123C] px-5 font-bold text-white hover:bg-[#9F1239]"
              >
                {reportMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                {reportMutation.isPending ? 'Submitting...' : 'Submit Report'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
