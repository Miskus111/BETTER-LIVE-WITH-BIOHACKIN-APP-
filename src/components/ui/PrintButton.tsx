'use client'

import { Printer } from 'lucide-react'

/** Opens the browser's print dialog (where "Save as PDF" lives too). */
export function PrintButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="btn btn-primary !py-2"
      onClick={() => window.print()}
      data-testid="print"
    >
      <Printer size={15} aria-hidden /> {label}
    </button>
  )
}
