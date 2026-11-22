type GenerateReplyMessage = {
  type: "MENA_AI_GENERATE_REPLY"
  serverUrl: string
  customerMessage: string
  tone: string
  language: string
  customerLanguage: string
  darijaScript: "latin" | "arabic"
  channel: string
  count: number
}

chrome.runtime.onMessage.addListener((message: GenerateReplyMessage, _sender, sendResponse) => {
  if (message.type !== "MENA_AI_GENERATE_REPLY") return false

  generateReply(message)
    .then((response) => sendResponse(response))
    .catch((error) => {
      sendResponse({
        ok: false,
        error: error instanceof Error ? error.message : "Failed to connect to MENA AI server.",
      })
    })

  return true
})

async function generateReply(message: GenerateReplyMessage) {
  let parsedServer: URL
  try {
    parsedServer = new URL(message.serverUrl.trim())
  } catch {
    return { ok: false, error: "Enter a valid MENA AI server URL in the extension settings." }
  }
  const isLocalHttp = parsedServer.protocol === "http:" && ["localhost", "127.0.0.1"].includes(parsedServer.hostname)
  if ((parsedServer.protocol !== "https:" && !isLocalHttp) || parsedServer.username || parsedServer.password) {
    return { ok: false, error: "Use an HTTPS MENA AI server. HTTP is allowed only for localhost." }
  }
  const server = parsedServer.origin
  const hasHostPermission = await new Promise<boolean>((resolve) => {
    chrome.permissions.contains({ origins: [`${server}/*`] }, resolve)
  })
  if (!hasHostPermission) {
    return { ok: false, error: "Open the extension settings and test this server to grant access first." }
  }

  const response = await fetch(`${server}/api/generate-reply`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({
      customerMessage: message.customerMessage,
      tone: message.tone,
      language: message.language,
      customerLanguage: message.customerLanguage,
      darijaScript: message.darijaScript,
      channel: message.channel,
      count: message.count,
    }),
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    if (response.status === 401) {
      return {
        ok: false,
        error: "Sign in to your MENA AI account before generating replies.",
      }
    }

    return {
      ok: false,
      error: data.error || `Server responded with ${response.status}`,
    }
  }

  await markExtensionConnected(server).catch(() => {
    // Non-blocking telemetry ping; reply generation should still succeed.
  })

  return {
    ok: true,
    replies: Array.isArray(data.replies) ? data.replies : [],
  }
}

async function markExtensionConnected(server: string) {
  await fetch(`${server}/api/extension/connect`, {
    method: "POST",
    credentials: "include",
  })
}
