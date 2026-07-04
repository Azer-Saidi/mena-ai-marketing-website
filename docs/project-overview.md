# MENA AI — Project Overview

MENA AI is a web-first, AI-powered marketing and customer relationship management (CRM) platform designed specifically for Small and Medium Enterprises (SMEs) in the Middle East and North Africa (MENA) region. It helps business owners generate localized social media content and respond to customer queries in natural, dialect-aware Arabic and English without needing a full-time marketing team.

---

## 🌟 Core Pillars & Product Features

MENA AI goes beyond basic ChatGPT wrappers by incorporating specialized features tailored to regional B2B workflows and production-grade engineering:

### 1. Dialect-Aware Localization & Natural RTL Outputs
*   **Cultural Nuance:** The AI content engine supports not only Modern Standard Arabic and English, but also specific regional dialects including **Egyptian**, **Khaleeji (Gulf)**, **Maghrebi (North African)**, and **Levantine**.
*   **RTL-Safe Design:** The frontend layout automatically handles text direction. The post generator and reply text editors adapt dynamically to RTL (`dir="rtl"`) when Arabic is selected, preventing broken layouts, formatting issues, or misaligned punctuation.

### 2. Smart Browser Extension (WhatsApp Web Integration)
To solve the friction of copying and pasting messages between communication apps and the dashboard, the platform includes a native web extension:
*   **Workflow Overlay:** Living directly on `web.whatsapp.com`, the extension injects a professional **"🤖 Suggest Reply"** button into the chat footer.
*   **Linguistic Context Detection:** Reads the last incoming customer query from the active chat window, requests suggestions from the central API, and returns 3 distinct dialect-aware response options.
*   **One-Click Injection:** Injects the selected reply directly into the WhatsApp message composition box using the DOM API, saving time and preventing typos.
*   **Configurable Environment:** Built using the **Plasmo** extension framework, featuring an options popup that allows users to configure and test connections to their hosted MENA AI server.

### 3. Contextual Business Profiling (Context Injection)
The platform lets users configure a detailed **Business Profile** (industry, location, target customers, brand tone, description, and preferred Arabic dialect).
*   Rather than sending raw prompts, the backend retrieves this profile dynamically and injects it as context before calling the LLM.
*   This ensures that every post or message reply matches the business's brand voice and geography without the user re-entering details.

### 4. Client Inbox & Lightweight CRM Wedge
Recognizing that many SMEs manage their business transactions entirely over manual chat applications, MENA AI provides a simple **Client Inbox**:
*   Acts as a lightweight CRM to manually log, organize, and search customer conversation history.
*   Allows sorting logs by channel (WhatsApp, Instagram, Facebook, Manual) and tagging customers (e.g. "High Value", "Follow-up") with custom notes.

### 5. Multi-Provider AI Architecture
To bypass the free-tier rate limitations of single providers and ensure high availability, the backend is built with a flexible, multi-provider fallback strategy controlled via environment variables:
*   **Primary Providers:** Full integration with **Gemini** (`gemini-2.0-flash`) and **Groq** (`llama-3.3-70b-versatile`) to handle production traffic efficiently.
*   **Default/Fallback:** **OpenRouter** API (`meta-llama/llama-3.3-70b-instruct:free`).
*   **Local Development:** Optional **Ollama** support (`llama3.2`) for zero-cost offline development.

### 6. Seamless Sandbox & Resilient Mock Modes
To guarantee a smooth onboarding, demo, or developer testing experience:
*   If **Supabase** or **AI API keys** are not configured in the `.env.local` file, the platform does not crash.
*   Instead, it displays friendly warning banners explaining what environment variables are missing and enters a **polished interactive demo mode** using rich pre-designed mock structures. Users can still click, select options, copy text, edit data, and test the user flow immediately.

---

## 🛠️ Technical Stack

```
┌────────────────────────────────────────────────────────┐
│                   MENA AI Ecosystem                    │
└────────────────────────────────────────────────────────┘
                           │
      ┌────────────────────┴────────────────────┐
      ▼                                         ▼
┌──────────────┐                          ┌──────────────┐
│  Dashboard   │                          │  Browser Ext │
│  (Next.js)   │◄─── REST APIs (json) ────│   (Plasmo)   │
└──────┬───────┘                          └──────────────┘
       │
       ├────────────────────────────────────────┐
       ▼                                        ▼
┌──────────────┐                          ┌──────────────┐
│   Database   │                          │  AI Router   │
│  (Supabase)  │                          │(Gemini/Groq) │
└──────────────┘                          └──────────────┘
```

*   **Main Web Framework:** Next.js (App Router, Tailwind CSS, TypeScript)
*   **Browser Extension:** Plasmo Framework (React, TypeScript, Chrome Storage & Messaging APIs)
*   **Database & Auth:** Supabase (PostgreSQL, Row Level Security (RLS) policies, SSR client authentication)
*   **AI Integration:** Native HTTP fetch handlers connected to Gemini, Groq, OpenRouter, OpenAI, and Ollama APIs
*   **State Management & Theme:** Custom React Context providers for dark mode and global configuration
*   **UI Components & Styling:** Tailwind CSS, Lucide React icons, and RTL-first CSS directions

