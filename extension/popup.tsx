import { useState, useEffect } from "react"

const DEFAULT_SERVER = "http://127.0.0.1:3000"

function normalizeServerUrl(value: string) {
  const url = new URL(value.trim())
  const isLocalHttp = url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname)
  if ((url.protocol !== "https:" && !isLocalHttp) || url.username || url.password) {
    throw new Error("Use an HTTPS server URL. HTTP is allowed only for localhost.")
  }
  return url.origin
}

function requestServerPermission(origin: string) {
  return new Promise<boolean>((resolve) => {
    chrome.permissions.request({ origins: [`${origin}/*`] }, resolve)
  })
}

interface MenaAiStorage {
  menaAiServer?: string
}

function IndexPopup() {
  const [serverUrl, setServerUrl] = useState(DEFAULT_SERVER)
  const [status, setStatus] = useState<"idle" | "checking" | "ok" | "auth" | "error" | "permission" | "demo" | "invalid">("idle")
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    chrome.storage.sync.get(["menaAiServer"], (result: MenaAiStorage) => {
      if (result.menaAiServer) {
        setServerUrl(result.menaAiServer)
      }
    })
  }, [])

  const saveSettings = () => {
    let url: string
    try {
      url = normalizeServerUrl(serverUrl)
    } catch {
      setStatus("invalid")
      return
    }
    chrome.storage.sync.set({ menaAiServer: url }, () => {
      setServerUrl(url)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    })
  }

  const checkConnection = async () => {
    setStatus("checking")
    let url: string
    try {
      url = normalizeServerUrl(serverUrl)
    } catch {
      setStatus("invalid")
      return
    }
    try {
      const permitted = await requestServerPermission(url)
      if (!permitted) {
        setStatus("permission")
        return
      }
      const res = await fetch(`${url}/api/extension/connect`, {
        method: "POST",
        credentials: "include",
      })

      if (res.ok) {
        const data = await res.json().catch(() => ({}))
        if (data.isDemo === true) {
          setStatus("demo")
        } else {
          setStatus("ok")
          chrome.storage.sync.set({ menaAiServer: url })
          setServerUrl(url)
        }
      } else if (res.status === 401) {
        setStatus("auth")
      } else {
        setStatus("error")
      }
    } catch {
      setStatus("error")
    }
  }

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.logoBadge}>🤖</div>
        <div>
          <h1 style={styles.title}>MENA AI</h1>
          <p style={styles.subtitle}>Smart Reply for WhatsApp</p>
        </div>
      </div>

      {/* Divider */}
      <div style={styles.divider} />

      {/* Server URL config */}
      <label style={styles.label}>Server URL</label>
      <input
        style={styles.input}
        value={serverUrl}
        onChange={(e) => setServerUrl(e.target.value)}
        placeholder="http://127.0.0.1:3000"
      />

      {/* Action buttons */}
      <div style={styles.actions}>
        <button style={styles.btnPrimary} onClick={saveSettings}>
          {saved ? "✓ Saved" : "Save"}
        </button>
        <button style={styles.btnSecondary} onClick={checkConnection}>
          {status === "checking" ? "..." : "Test Connection"}
        </button>
      </div>

      {/* Status indicator */}
      {status === "ok" && (
        <div style={{ ...styles.statusBar, background: "#dcfce7", color: "#166534" }}>
          ✓ Extension connected and authenticated
        </div>
      )}
      {status === "auth" && (
        <div style={{ ...styles.statusBar, background: "#fffbeb", color: "#92400e" }}>
          ⚠️ Open MENA AI and sign in first, then test connection again
        </div>
      )}
      {status === "error" && (
        <div style={{ ...styles.statusBar, background: "#fef2f2", color: "#991b1b" }}>
          ✗ Could not reach server — make sure it is running
        </div>
      )}
      {status === "permission" && (
        <div style={{ ...styles.statusBar, background: "#fffbeb", color: "#92400e" }}>
          Allow access to this MENA AI server in Chrome, then test the connection again.
        </div>
      )}
      {status === "demo" && (
        <div style={{ ...styles.statusBar, background: "#fffbeb", color: "#92400e" }}>
          Server reached in demo mode. Sign in and configure Supabase before using real replies.
        </div>
      )}
      {status === "invalid" && (
        <div style={{ ...styles.statusBar, background: "#fef2f2", color: "#991b1b" }}>
          Enter a valid HTTPS server URL. HTTP is allowed only for localhost.
        </div>
      )}

      {/* Footer */}
      <div style={styles.divider} />
      <p style={styles.footer}>
        Open <strong>web.whatsapp.com</strong> to see the reply button in your chats.
      </p>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    width: 340,
    padding: 20,
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    color: "#1a1a2e",
    background: "#ffffff",
  },
  header: {
    display: "flex",
    alignItems: "center",
    gap: 12,
  },
  logoBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 20,
    flexShrink: 0,
  },
  title: {
    margin: 0,
    fontSize: 18,
    fontWeight: 700,
    letterSpacing: "-0.02em",
  },
  subtitle: {
    margin: 0,
    fontSize: 12,
    color: "#6b7280",
  },
  divider: {
    height: 1,
    background: "#e5e7eb",
    margin: "14px 0",
  },
  label: {
    display: "block",
    fontSize: 12,
    fontWeight: 600,
    marginBottom: 6,
    color: "#374151",
  },
  input: {
    width: "100%",
    boxSizing: "border-box" as const,
    height: 36,
    borderRadius: 8,
    border: "1px solid #d1d5db",
    padding: "0 10px",
    fontSize: 13,
    outline: "none",
  },
  actions: {
    display: "flex",
    gap: 8,
    marginTop: 12,
  },
  btnPrimary: {
    flex: 1,
    height: 34,
    borderRadius: 8,
    border: "none",
    background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
    color: "#fff",
    fontSize: 13,
    fontWeight: 600,
    cursor: "pointer",
  },
  btnSecondary: {
    flex: 1,
    height: 34,
    borderRadius: 8,
    border: "1px solid #d1d5db",
    background: "#f9fafb",
    color: "#374151",
    fontSize: 13,
    fontWeight: 500,
    cursor: "pointer",
  },
  statusBar: {
    marginTop: 10,
    padding: "8px 12px",
    borderRadius: 8,
    fontSize: 12,
    fontWeight: 500,
  },
  footer: {
    fontSize: 11,
    color: "#9ca3af",
    margin: 0,
    lineHeight: 1.5,
  },
}

export default IndexPopup
