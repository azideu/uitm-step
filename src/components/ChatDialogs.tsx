import { AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

export { REPORT_REASONS, ReportUserDialog } from './ReportUserDialog'

const UNSAFE_CONTENT_RE =
  /(?:\b(?:https?:\/\/|www\.)\S+|\b(?:whatsapp|wa\.me|telegram|t\.me|discord\.gg)\b|\b\d[\d\s()\-+.]{6,}\d\b)/i

export function containsUnsafeContent(text: string): boolean {
  return UNSAFE_CONTENT_RE.test(text)
}

export function SafetyWarningDialog({
  open,
  onOpenChange,
  onConfirmSend,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirmSend: () => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm border border-[#DCD3EC] bg-white p-6">
        <DialogHeader className="items-center text-center">
          <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full border border-[#B89200]/35 bg-[#FFFBE8] text-[#8A6D00]">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <DialogTitle className="font-display text-lg font-bold text-[#14111D]">
            Keep communication on UiTM STEP
          </DialogTitle>
          <DialogDescription className="mt-1 text-center text-sm leading-relaxed text-[#4B3D60]">
            Your message looks like it includes a phone number, link, or
            external chat app. Keeping briefs and settlement on-platform
            protects both students if a dispute comes up.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="mt-2 flex-row gap-2 sm:justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="flex-1 rounded-full border-[#DCD3EC] bg-white font-semibold text-[#4B3D60]"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => {
              onOpenChange(false)
              onConfirmSend()
            }}
            className="flex-1 rounded-full bg-[#8A6D00] font-bold text-white hover:bg-[#735A00]"
          >
            Send Anyway
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
