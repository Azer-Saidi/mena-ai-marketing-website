'use client'

import { motion } from 'motion/react'
import { Sparkles, Send, Wand2 } from 'lucide-react'
import { Logo } from '@/components/logo'
import { useApp } from '@/components/providers'

export function WhatsAppMockup() {
  const { t, lang } = useApp()
  const isArabic = lang === 'ar'

  return (
    <div className="relative mx-auto w-full max-w-lg">
      {/* browser chrome */}
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-2xl shadow-primary/5 ring-1 ring-black/5">
        <div className="flex items-center gap-2 border-b border-border bg-muted/50 px-4 py-3">
          <span className="size-3 rounded-full bg-destructive/60" />
          <span className="size-3 rounded-full bg-accent" />
          <span className="size-3 rounded-full bg-primary/60" />
          <div className="mx-auto flex items-center gap-2 rounded-md bg-background px-3 py-1 text-xs text-muted-foreground" dir="ltr">
            web.whatsapp.com
          </div>
        </div>

        {/* chat body */}
        <div className="flex flex-col gap-3 bg-muted/20 px-4 py-5">
          <div className="flex items-center gap-2 pb-1">
            <span className="flex size-8 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary">
              {isArabic ? 'ن' : 'N'}
            </span>
            <div>
              <p className="text-sm font-semibold text-foreground">{t('mockup.contact')}</p>
              <p className="text-xs text-muted-foreground">{t('mockup.status')}</p>
            </div>
          </div>

          <span className="self-start rounded-full bg-muted px-2.5 py-1 text-[10px] font-medium text-muted-foreground">
            {t('mockup.sampleLabel')}
          </span>

          {/* incoming message */}
          <div
            className="max-w-[80%] self-start rounded-2xl rounded-bl-sm bg-card px-3.5 py-2.5 text-sm text-card-foreground shadow-sm"
            dir={isArabic ? 'rtl' : 'ltr'}
          >
            {t('mockup.incoming')}
          </div>

          {/* AI reply popover */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ delay: 0.9, duration: 0.5 }}
            className="max-w-[92%] self-end rounded-2xl border border-primary/30 bg-primary/5 p-3 shadow-lg"
          >
            <div className="flex items-center justify-between gap-2 pb-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                <Sparkles className="size-3.5" />
                {t('mockup.badge')}
              </span>
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                {t('mockup.suggested')}
              </span>
            </div>
            <p
              className="rounded-xl bg-card px-3 py-2 text-sm leading-relaxed text-card-foreground"
              dir={isArabic ? 'rtl' : 'ltr'}
            >
              {t('mockup.reply')}
            </p>
            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-95"
              >
                <Send className="size-3.5" />
                {t('mockup.insertReply')}
              </button>
              <button
                type="button"
                className="flex items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-foreground hover:bg-muted/50"
              >
                <Wand2 className="size-3.5" />
                {t('mockup.rephrase')}
              </button>
            </div>
          </motion.div>

          {/* input bar with injected button */}
          <div className="mt-1 flex items-center gap-2 rounded-full border border-border bg-card px-3 py-2">
            <span className="flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm">
              <Sparkles className="size-3.5" />
            </span>
            <span className="text-sm text-muted-foreground">{t('mockup.placeholder')}</span>
          </div>
        </div>
      </div>

      {/* floating badge */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.2, duration: 0.5 }}
        className="absolute -bottom-5 start-6 flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 shadow-xl"
      >
        <Logo showText={false} />
        <span className="text-xs font-medium text-foreground">{t('mockup.extensionActive')}</span>
        <span className="flex size-2 rounded-full bg-primary" />
      </motion.div>
    </div>
  )
}
