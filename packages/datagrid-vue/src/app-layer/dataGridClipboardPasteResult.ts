export type DataGridClipboardPasteResultStatus = "success" | "partial" | "rejected" | "no-op"
export type DataGridClipboardPasteRejectionReason = "invalid-value" | "non-editable" | "out-of-range" | "unsupported"

export interface DataGridClipboardPasteRejection {
  source: { row: number; column: number }
  target?: { rowId: string | number; columnKey: string }
  reason: DataGridClipboardPasteRejectionReason
}

export interface DataGridClipboardPasteResult {
  status: DataGridClipboardPasteResultStatus
  attemptedCount: number
  appliedCount: number
  unchangedCount: number
  rejectedCount: number
  rejections: readonly DataGridClipboardPasteRejection[]
}
