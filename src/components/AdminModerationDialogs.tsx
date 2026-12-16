import { AlertTriangle, Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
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
import { Textarea } from '@/components/ui/textarea'
import type { OrderStatus } from '../server/admin'

export type AdminConfirmAction =
  | {
      kind: 'ban_report'
      reportId: number
      reportedName: string
      reportedStudentEmail: string
      initialNote: string
    }
  | {
      kind: 'reject_appeal'
      appealId: number
      userName: string
      studentId: string
      initialNote: string
    }
  | {
      kind: 'override_order'
      orderId: number
      gigTitle: string
      currentStatus: OrderStatus
      nextStatus: OrderStatus
    }
  | {
      kind: 'ban_user'
      userId: number
      userName: string
      studentId: string
    }

export function AdminModerationDialog({
  action,
  isPending,
  onClose,
  onConfirm,
}: {
  action: AdminConfirmAction | null
  isPending: boolean
  onClose: () => void
  onConfirm: (note: string) => void
}) {
  const [note, setNote] = useState('')

  useEffect(() => {
    if (!action) {
      setNote('')
      return
    }
    if (action.kind === 'ban_report' || action.kind === 'reject_appeal') {
      setNote(action.initialNote)
    } else {
      setNote('')
    }
  }, [action])

  if (!action) return null

  const title =
    action.kind === 'ban_report'
      ? `Suspend ${action.reportedName}?`
      : action.kind === 'reject_appeal'
        ? `Reject Appeal #${action.appealId}?`
        : action.kind === 'override_order'
          ? `Override Order #${action.orderId}?`
          : `Suspend ${action.userName}?`

  const description =
    action.kind === 'ban_report'
      ? `Suspending ${action.reportedName} (${action.reportedStudentEmail}) immediately sets their role to banned and deactivates all of their active marketplace gigs.`
      : action.kind === 'reject_appeal'
        ? `Rejecting the appeal for ${action.userName} (${action.studentId}) keeps their account permanently suspended. Any feedback entered below will appear on their /banned page.`
        : action.kind === 'override_order'
          ? `This will force Order #${action.orderId} (${action.gigTitle}) from ${action.currentStatus} to ${action.nextStatus}. Use status overrides only when resolving disputes or payment discrepancies.`
          : `Suspending ${action.userName} (${action.studentId}) immediately revokes student access and hides all of their active marketplace gigs.`

  const confirmLabel =
    action.kind === 'ban_report' || action.kind === 'ban_user'
      ? 'Confirm Suspension'
      : action.kind === 'reject_appeal'
        ? 'Confirm Permanent Rejection'
        : 'Confirm Status Override'

  const showNoteInput =
    action.kind === 'ban_report' || action.kind === 'reject_appeal'

  const isDestructive = action.kind !== 'override_order'

  return (
    <Dialog open={Boolean(action)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md border border-[#DCD3EC] bg-white p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display text-lg font-bold text-[#14111D]">
            <AlertTriangle
              className={`h-5 w-5 shrink-0 ${
                isDestructive ? 'text-[#BE123C]' : 'text-[#330066]'
              }`}
              aria-hidden="true"
            />
            {title}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-[#4B3D60]">
            {description}
          </DialogDescription>
        </DialogHeader>

        {showNoteInput && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label
                htmlFor="admin-dialog-note"
                className="text-xs font-bold text-[#1B112B]"
              >
                {action.kind === 'reject_appeal'
                  ? 'Admin Feedback for Student (Optional)'
                  : 'Moderator Note (Optional)'}
              </Label>
              <span className="font-mono text-xs text-[#65577B] tabular-nums">
                {note.trim().length}/500
              </span>
            </div>
            <Textarea
              id="admin-dialog-note"
              rows={3}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                action.kind === 'reject_appeal'
                  ? 'Explain why the appeal was rejected...'
                  : 'Record evidence or moderation reasoning...'
              }
              className="bg-[#FAF9FC] p-3 text-sm text-[#14111D]"
            />
          </div>
        )}

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={onClose}
            className="rounded-full border-[#DCD3EC] bg-white font-semibold text-[#4B3D60]"
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={isPending}
            onClick={() => onConfirm(note.trim())}
            className={
              isDestructive
                ? 'rounded-full bg-[#BE123C] px-5 font-bold text-white hover:bg-[#9F1239]'
                : 'rounded-full px-5 font-bold'
            }
          >
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {isPending ? 'Applying...' : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
