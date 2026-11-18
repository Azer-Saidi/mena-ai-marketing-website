'use client'

import { useState, useTransition } from 'react'
import { Check, Copy, RefreshCw } from 'lucide-react'
import { regenerateProductsSyncToken } from '@/app/dashboard/profile/sync-token-actions'
import { useApp } from '@/components/providers'
import { Button } from '@/components/ui/button'
import { formatDateTime } from '@/lib/format'
import { toast } from 'sonner'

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
  const { t, lang } = useApp()
  const [token, setToken] = useState(syncToken)
  const [copied, setCopied] = useState(false)
  const [messageKey, setMessageKey] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  async function handleCopy() {
    if (!token) return
    try {
      await navigator.clipboard.writeText(token)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error(t('form.common.copyFailed'))
    }
  }

  function handleRegenerate() {
    startTransition(async () => {
      setMessageKey(null)
      const result = await regenerateProductsSyncToken()
      if (result.error) {
        setMessageKey(null)
        return
      }
      if (result.token) {
        setToken(result.token)
        setMessageKey('form.products.tokenRegenerated')
      }
    })
  }

  const lastSyncedLabel = lastSyncedAt
    ? t('form.products.lastSynced', { date: formatDateTime(lastSyncedAt, lang) })
    : t('form.products.notSynced')

  return (
    <div className="rounded-xl border border-border/50 bg-muted/10 p-4">
      <div className="grid gap-2">
        <label htmlFor="sheet_url" className="text-sm font-medium text-foreground">
          {t('form.products.sheetLabel')}
        </label>
        <p className="text-xs text-muted-foreground">{t('form.products.sheetDesc')}</p>
        <input
          id="sheet_url"
          value={sheetUrl ?? ''}
          onChange={(e) => onSheetUrlChange(e.target.value)}
          placeholder={t('form.products.sheetPlaceholder')}
          dir="ltr"
          className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none transition-all focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
        />
      </div>

      <div className="mt-4 grid gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
        <div>
          <p className="text-sm font-medium text-foreground">{t('form.products.tokenTitle')}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t('form.products.tokenDesc')}</p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center rtl:sm:flex-row-reverse">
          <code
            className="min-h-9 flex-1 overflow-x-auto rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs text-foreground"
            dir="ltr"
          >
            {token ?? t('form.products.generatingToken')}
          </code>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handleCopy} disabled={!token}>
              {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              {copied ? t('form.common.copied') : t('form.common.copy')}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={handleRegenerate} disabled={isPending}>
              <RefreshCw className={`size-4 ${isPending ? 'animate-spin' : ''}`} />
              {t('form.products.regenerate')}
            </Button>
          </div>
        </div>

        {messageKey && (
          <p className="text-xs text-muted-foreground">{t(messageKey as 'form.products.tokenRegenerated')}</p>
        )}
      </div>

      <div className="mt-3 inline-flex items-center gap-2 rounded-lg border border-border/60 bg-background px-3 py-2 text-xs text-muted-foreground">
        {lastSyncedLabel}
      </div>
    </div>
  )
}
