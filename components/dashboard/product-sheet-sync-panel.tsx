'use client'

import { useState, useTransition } from 'react'
import { Check, Copy, RefreshCw } from 'lucide-react'
import { regenerateProductsSyncToken } from '@/app/dashboard/profile/sync-token-actions'
import { Button } from '@/components/ui/button'
import { formatLastSynced } from '@/lib/business-profile/constants'

type ProductSheetSyncPanelProps = {
  syncToken: string | null
  sheetUrl: string | null
  lastSyncedAt: string | null
  onSheetUrlChange: (value: string) => void
}

export function ProductSheetSyncPanel({
  syncToken,
  sheetUrl,
  lastSyncedAt,
  onSheetUrlChange,
}: ProductSheetSyncPanelProps) {
  const [token, setToken] = useState(syncToken)
  const [copied, setCopied] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  async function handleCopy() {
    if (!token) return
    await navigator.clipboard.writeText(token)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2000)
  }

  function handleRegenerate() {
    startTransition(async () => {
      setMessage(null)
      const result = await regenerateProductsSyncToken()
      if (result.error) {
        setMessage(result.error)
        return
      }
      if (result.token) {
        setToken(result.token)
        setMessage('Sync token regenerated. Update your n8n workflow with the new token.')
      }
    })
  }

  return (
    <div className="rounded-xl border border-border/50 bg-muted/10 p-4">
      <div className="grid gap-2">
        <label htmlFor="sheet_url" className="text-sm font-medium text-foreground">
          Google Sheet product/inventory link
        </label>
        <p className="text-xs text-muted-foreground">
          Optional — share your sheet with view access, then paste the link here.
        </p>
        <input
          id="sheet_url"
          value={sheetUrl ?? ''}
          onChange={(e) => onSheetUrlChange(e.target.value)}
          placeholder="https://docs.google.com/spreadsheets/d/…"
          dir="ltr"
          className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none transition-all focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
        />
      </div>

      <div className="mt-4 grid gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
        <div>
          <p className="text-sm font-medium text-foreground">n8n sync token</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Paste this token into your n8n workflow&apos;s HTTP Request node. Treat it like a password.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <code
            className="min-h-9 flex-1 overflow-x-auto rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs text-foreground"
            dir="ltr"
          >
            {token ?? 'Generating token…'}
          </code>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handleCopy} disabled={!token}>
              {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={handleRegenerate} disabled={isPending}>
              <RefreshCw className={`size-4 ${isPending ? 'animate-spin' : ''}`} />
              Regenerate
            </Button>
          </div>
        </div>

        {message && <p className="text-xs text-muted-foreground">{message}</p>}
      </div>

      <div className="mt-3 inline-flex items-center gap-2 rounded-lg border border-border/60 bg-background px-3 py-2 text-xs text-muted-foreground">
        Last synced: {formatLastSynced(lastSyncedAt)}
      </div>
    </div>
  )
}
