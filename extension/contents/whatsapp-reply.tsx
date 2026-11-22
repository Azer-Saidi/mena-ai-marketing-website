import type { PlasmoCSConfig } from "plasmo"
import { useEffect } from "react"
import { createRoot } from "react-dom/client"

// Only run on WhatsApp Web
export const config: PlasmoCSConfig = {
  matches: ["https://web.whatsapp.com/*"],
  run_at: "document_idle",
}

// ──── Constants ────
const BUTTON_ID = "mena-ai-suggest-btn"
const PANEL_ID = "mena-ai-reply-panel"
const DEFAULT_SERVER = "http://127.0.0.1:3000"
const CHECK_INTERVAL = 2000

type GenerateReplyResponse = {
  ok: boolean
  replies?: string[]
  error?: string
}

interface MenaAiStorage {
  menaAiServer?: string
}

// ──── Helper: get server URL from storage ────
function getServerUrl(): Promise<string> {
  return new Promise((resolve) => {
    chrome.storage.sync.get(["menaAiServer"], (result: MenaAiStorage) => {
      resolve(result.menaAiServer || DEFAULT_SERVER)
    })
  })
}

// ──── Helper: extract the last incoming message from the active chat ────
function getLastIncomingMessage(): string | null {
  const incomingSelectors = [
    'div.message-in span.selectable-text',
    'div.message-in [data-pre-plain-text] span.selectable-text',
    '[data-testid="msg-container"] div.message-in span.selectable-text',
    '[role="row"] div.message-in span.selectable-text',
  ]

  for (const selector of incomingSelectors) {
    const incoming = Array.from(document.querySelectorAll<HTMLElement>(selector))
      .map((element) => element.textContent?.trim())
      .filter(isUsefulMessage)

    if (incoming.length > 0) {
      return incoming[incoming.length - 1]
    }
  }

  const chatMessages = Array.from(
    document.querySelectorAll<HTMLElement>(
      '#main span.selectable-text, main span.selectable-text, [data-pre-plain-text] span.selectable-text'
    )
  )
    .filter((element) => !element.closest(".message-out"))
    .map((element) => element.textContent?.trim())
    .filter(isUsefulMessage)

  return chatMessages[chatMessages.length - 1] || null
}

function isUsefulMessage(text: string | null | undefined): text is string {
  return Boolean(text && text.length > 1 && !/^\d{1,2}:\d{2}\s*(AM|PM)?$/i.test(text))
}

function generateRepliesViaBackground({
  serverUrl,
  customerMessage,
}: {
  serverUrl: string
  customerMessage: string
}): Promise<GenerateReplyResponse> {
  const detected = detectReplyLanguage(customerMessage)
  return chrome.runtime.sendMessage({
    type: "MENA_AI_GENERATE_REPLY",
    serverUrl,
    customerMessage,
    tone: "Friendly",
    language: detected.language,
    customerLanguage: detected.customerLanguage,
    darijaScript: detected.darijaScript,
    channel: "whatsapp",
    count: 3,
  })
}

function detectReplyLanguage(message: string) {
  const arabicScript = /[\u0600-\u06ff]/u.test(message)
  const tunisianArabic = /(?:شنوة|شنو|قداش|بقداش|وين|توا|عسلامة|باهي|نحب|عندكم|كيفاش|برشا)/u.test(message)
  const tunisianLatin = /\b(?:chneya|chnowa|chnou|barcha|brcha|win|wa9tech|we9tech|nheb|n7eb|3andkom|3andek|b9adech|b9addech|9adech|tawa|taw|behi|behy|mta3|ena|kifech)\b/i.test(message)
  if (arabicScript) {
    return {
      language: "Arabic",
      customerLanguage: tunisianArabic ? "darija-ar" : "ar",
      darijaScript: "arabic",
    }
  }
  if (tunisianLatin) {
    return { language: "Arabic", customerLanguage: "darija-latn", darijaScript: "latin" }
  }

  const french = /\b(?:bonjour|bonsoir|merci|combien|prix|livraison|disponible|vous|votre|est-ce|commande|produit|je|nous|avec|pour|une|des)\b/i.test(message) || /[àâçéèêëîïôûùüÿœæ]/i.test(message)
  return french
    ? { language: "French", customerLanguage: "fr", darijaScript: "arabic" }
    : { language: "English", customerLanguage: "en", darijaScript: "arabic" }
}

// ──── Helper: type text into the WhatsApp compose box ────
function injectTextIntoCompose(text: string) {
  const composeBox = document.querySelector(
    'div[contenteditable="true"][data-tab="10"]'
  ) as HTMLElement | null

  if (!composeBox) {
    // Fallback: try the footer compose area
    const fallback = document.querySelector(
      'footer div[contenteditable="true"]'
    ) as HTMLElement | null
    if (fallback) {
      fallback.focus()
      document.execCommand("insertText", false, text)
      return true
    }
    return false
  }

  composeBox.focus()
  document.execCommand("insertText", false, text)
  return true
}

// ──── Reply Panel Component ────
function ReplyPanel({
  replies,
  isLoading,
  error,
  onInject,
  onClose,
}: {
  replies: string[]
  isLoading: boolean
  error: string
  onInject: (text: string) => void
  onClose: () => void
}) {
  return (
    <div style={panelStyles.container}>
      {/* Header */}
      <div style={panelStyles.header}>
        <span style={panelStyles.headerTitle}>🤖 MENA AI Replies</span>
        <button style={panelStyles.closeBtn} onClick={onClose}>
          ✕
        </button>
      </div>

      {/* Body */}
      <div style={panelStyles.body}>
        {isLoading && (
          <div style={panelStyles.loadingState}>
            <div style={panelStyles.spinner} />
            <span>Generating replies...</span>
          </div>
        )}

        {error && (
          <div style={panelStyles.errorBox}>
            ⚠️ {error}
          </div>
        )}

        {!isLoading &&
          !error &&
          replies.map((reply, i) => (
            <div key={i} style={panelStyles.replyCard}>
              <p style={panelStyles.replyText}>{reply}</p>
              <div style={panelStyles.replyActions}>
                <button
                  style={panelStyles.injectBtn}
                  onClick={() => onInject(reply)}
                >
                  ↵ Use this reply
                </button>
                <button
                  style={panelStyles.copyBtn}
                  onClick={() => navigator.clipboard.writeText(reply)}
                >
                  Copy
                </button>
              </div>
            </div>
          ))}

        {!isLoading && !error && replies.length === 0 && (
          <p style={panelStyles.emptyText}>
            Click "Suggest Reply" to generate AI response options for the last
            customer message.
          </p>
        )}
      </div>
    </div>
  )
}

// ──── Main Content Script Logic ────
function main() {
  // Prevent double-injection
  if (document.getElementById(BUTTON_ID)) return

  // Periodically check for the WhatsApp footer compose area to inject the button
  const interval = setInterval(() => {
    const footer = document.querySelector("footer")
    if (!footer) return

    // Check if button already exists
    if (document.getElementById(BUTTON_ID)) return

    // Create the suggest button
    const btn = document.createElement("button")
    btn.id = BUTTON_ID
    btn.textContent = "🤖 Suggest Reply"
    Object.assign(btn.style, buttonStyles)

    // Create a container for the reply panel
    let panelContainer = document.getElementById(PANEL_ID)
    if (!panelContainer) {
      panelContainer = document.createElement("div")
      panelContainer.id = PANEL_ID
      // Position the panel above the footer
      const footerParent = footer.parentElement || document.body
      footerParent.style.position = "relative"
      footerParent.appendChild(panelContainer)
    }

    let panelRoot: ReturnType<typeof createRoot> | null = null
    let panelVisible = false

    function renderPanel(
      replies: string[],
      isLoading: boolean,
      error: string
    ) {
      if (!panelRoot) {
        panelRoot = createRoot(panelContainer!)
      }
      panelRoot.render(
        <ReplyPanel
          replies={replies}
          isLoading={isLoading}
          error={error}
          onInject={(text) => {
            injectTextIntoCompose(text)
            // Close panel after injection
            panelContainer!.style.display = "none"
            panelVisible = false
          }}
          onClose={() => {
            panelContainer!.style.display = "none"
            panelVisible = false
          }}
        />
      )
      panelContainer!.style.display = "block"
      panelVisible = true
    }

    btn.addEventListener("click", async () => {
      // If panel is already visible, toggle it off
      if (panelVisible) {
        panelContainer!.style.display = "none"
        panelVisible = false
        return
      }

      const message = getLastIncomingMessage()
      if (!message) {
        renderPanel([], false, "No incoming message found in this chat.")
        return
      }

      // Show loading
      renderPanel([], true, "")

      try {
        const server = await getServerUrl()
        const data = await generateRepliesViaBackground({
          serverUrl: server,
          customerMessage: message,
        })

        if (!data.ok) {
          throw new Error(data.error || "Failed to connect to MENA AI server.")
        }

        renderPanel(data.replies || [], false, "")
      } catch (err) {
        renderPanel(
          [],
          false,
          err instanceof Error
            ? err.message
            : "Failed to connect to MENA AI server."
        )
      }
    })

    // Insert button into the footer area
    footer.style.position = "relative"
    footer.appendChild(btn)

    // Stop checking once we've injected
    clearInterval(interval)
  }, CHECK_INTERVAL)
}

// ──── Styles ────
const buttonStyles: Partial<CSSStyleDeclaration> = {
  position: "absolute",
  top: "-44px",
  right: "16px",
  zIndex: "999",
  height: "34px",
  padding: "0 14px",
  borderRadius: "17px",
  border: "none",
  background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
  color: "#fff",
  fontSize: "12px",
  fontWeight: "600",
  cursor: "pointer",
  boxShadow: "0 2px 8px rgba(99,102,241,.35)",
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  transition: "transform .15s, box-shadow .15s",
}

const panelStyles: Record<string, React.CSSProperties> = {
  container: {
    position: "absolute",
    bottom: 70,
    right: 16,
    width: 360,
    maxHeight: 420,
    background: "#ffffff",
    borderRadius: 16,
    boxShadow: "0 8px 32px rgba(0,0,0,.18)",
    border: "1px solid #e5e7eb",
    zIndex: 9999,
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    overflow: "hidden",
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "12px 16px",
    borderBottom: "1px solid #f3f4f6",
    background: "linear-gradient(135deg, #f5f3ff, #ede9fe)",
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: 700,
    color: "#1a1a2e",
  },
  closeBtn: {
    width: 24,
    height: 24,
    borderRadius: 6,
    border: "none",
    background: "transparent",
    cursor: "pointer",
    fontSize: 14,
    color: "#6b7280",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    padding: 12,
    overflowY: "auto" as const,
    maxHeight: 340,
  },
  loadingState: {
    display: "flex",
    flexDirection: "column" as const,
    alignItems: "center",
    gap: 10,
    padding: "28px 0",
    color: "#6b7280",
    fontSize: 13,
  },
  spinner: {
    width: 28,
    height: 28,
    border: "3px solid #e5e7eb",
    borderTopColor: "#6366f1",
    borderRadius: "50%",
    animation: "spin 0.7s linear infinite",
  },
  errorBox: {
    padding: "10px 14px",
    borderRadius: 10,
    background: "#fef2f2",
    color: "#991b1b",
    fontSize: 12,
    fontWeight: 500,
  },
  replyCard: {
    padding: 12,
    borderRadius: 10,
    border: "1px solid #e5e7eb",
    marginBottom: 8,
    background: "#fafafa",
  },
  replyText: {
    margin: 0,
    fontSize: 13,
    lineHeight: 1.55,
    color: "#1f2937",
    direction: "rtl" as const,
    textAlign: "right" as const,
  },
  replyActions: {
    display: "flex",
    gap: 6,
    marginTop: 8,
  },
  injectBtn: {
    flex: 1,
    height: 28,
    borderRadius: 6,
    border: "none",
    background: "#6366f1",
    color: "#fff",
    fontSize: 11,
    fontWeight: 600,
    cursor: "pointer",
  },
  copyBtn: {
    height: 28,
    padding: "0 10px",
    borderRadius: 6,
    border: "1px solid #d1d5db",
    background: "#fff",
    color: "#374151",
    fontSize: 11,
    fontWeight: 500,
    cursor: "pointer",
  },
  emptyText: {
    fontSize: 12,
    color: "#9ca3af",
    textAlign: "center" as const,
    padding: "20px 0",
    lineHeight: 1.5,
  },
}

// ──── Inject CSS animation for the spinner ────
const styleTag = document.createElement("style")
styleTag.textContent = `
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
  #${BUTTON_ID}:hover {
    transform: scale(1.05);
    box-shadow: 0 4px 14px rgba(99,102,241,.45);
  }
`
document.head.appendChild(styleTag)

// ──── Start ────
export default function WhatsAppReplyContent() {
  useEffect(() => {
    main()
  }, [])

  return null
}
