type GenerateReplyMessage = {
  type: "MENA_AI_GENERATE_REPLY"
  serverUrl: string
  customerMessage: string
  tone: string
  language: string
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
  const server = message.serverUrl.trim().replace(/\/+$/, "")
  const response = await fetch(`${server}/api/generate-reply`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({
      customerMessage: message.customerMessage,
      tone: message.tone,
      language: message.language,
      count: message.count,
    }),
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    if (response.status === 401) {
      return {
        ok: true,
        replies: generateDemoReplies(message.customerMessage, message.language),
        warning: "Demo replies shown because the website session is not signed in.",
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

function generateDemoReplies(customerMessage: string, language: string) {
  if (language.toLowerCase() === "arabic") {
    return [
      `أهلاً! شكراً لتواصلك معنا. بخصوص "${customerMessage.slice(0, 45)}..." نقدر نساعدك، ابعث لنا التفاصيل ونرد عليك بأسرع وقت.`,
      "مرحباً، يسعدنا خدمتك. ممكن ترسل لنا طلبك أو المقاس/اللون المطلوب حتى نأكد لك التوفر والسعر؟",
      "أهلاً وسهلاً! وصلتنا رسالتك، وسنراجع التفاصيل ونرجع لك خلال دقائق إن شاء الله.",
    ]
  }

  return [
    `Hi! Thanks for reaching out. Regarding "${customerMessage.slice(0, 45)}..." we can help. Send us the details and we will reply shortly.`,
    "Hello, happy to help. Could you send the product, size, or option you want so we can confirm availability and price?",
    "Thanks for your message. We received it and will get back to you with the details in a few minutes.",
  ]
}
