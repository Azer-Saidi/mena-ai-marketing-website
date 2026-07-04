# MENA AI — Dashboard In-Depth Guide

The logged-in dashboard is the core application surface where MENA SMEs manage their marketing operations. This document breaks down the dashboard's views, client components, backend API routes, and database integration details.

---

## 🖥️ Frontend Dashboard Views & Layout

### 1. Dashboard Shell (`components/dashboard/dashboard-shell.tsx`)
The application is wrapped in a consistent shell providing structure, navigation, and user state:
*   **Responsive Collapsible Sidebar:** Adapts between full width ($256\text{px}$) and icon-only mode ($72\text{px}$) for maximized workspace size.
*   **Global Styling & Theme Management:** Links into custom React Context to toggle between modern Dark Mode and Light Mode with micro-animations.
*   **Dynamic Active States:** Automatically tracks navigation pathnames to highlight current routes.
*   **Auth User Bar:** Displays user initials, email address, and a sign-out trigger linked to Supabase authentication actions.

### 2. Home Overview Page (`app/dashboard/page.tsx`)
Serves as the user's command center:
*   **Dynamic Greeting:** Greets the user (e.g., "☀️ Good morning", "🌙 Good evening") based on local system time.
*   **Analytics Stats Grid:** Displays four metrics reflecting current usage:
    1.  *Posts Generated* (current month)
    2.  *AI Replies* (current month)
    3.  *Conversations* (total manual logs saved)
    4.  *Free Plan Status* (remaining quota out of 10 posts)
*   **Quick Actions Cards:** High-visibility shortcut cards to jump to post generation, profile setup, AI Reply Bot, or CRM Inbox.

### 3. AI Post Generator (`components/dashboard/post-generator-form.tsx`)
A powerful split-pane generator interface:
*   **Input Controls:**
    *   *Topic or Offer:* Required text input (e.g., "Ramadan dessert box").
    *   *Target Audience:* Optional text input (e.g., "Moms in Cairo").
    *   *Platform Chips:* Selects Instagram, Facebook, or WhatsApp Status.
    *   *Tone Chips:* Selects Professional, Friendly, Witty, Persuasive, or Promotional.
    *   *Length Chips:* Selects Short, Medium, or Long.
    *   *Language/Dialect Chips:* Selects English or Arabic. Selecting Arabic displays a **Dialect selector** (Egyptian, Khaleeji, Maghrebi, Levantine).
*   **Interactive Output Panel:**
    *   Shows a loading spinner overlay with progress state during API calls.
    *   Renders generated text in an editable text area. If Arabic is generated, the layout changes to right-to-left (`dir="rtl"`) using Arabic-localized typography.
    *   *Action Triggers:* Allows copying to clipboard, saving drafts manually to the Database library, and quick regeneration.

### 4. AI Reply Bot (`components/dashboard/reply-bot-form.tsx`)
Helps owners respond to customers instantly:
*   **Message Input:** Paste raw customer messages. Textarea shifts to RTL mode when Arabic language is toggled.
*   **Business Context override:** Add optional custom guidelines or notes (e.g. "Cake is 250 EGP, free delivery above 500 EGP") to refine the suggestions.
*   **Triple Suggestion Grid:** The AI generates exactly **3 distinct response variations** (e.g. Direct, Warm, Question-led) so the user can choose the best fit.
*   **Actions:** Users can copy their favorite response or click **"Save to inbox"** to automatically push the customer query and reply into the CRM inbox.

### 5. Client Inbox CRM (`components/dashboard/inbox-view.tsx`)
A lightweight CRM inbox allowing manual logging and organization of customer interactions:
*   **Sidebar Panel:** 
    *   *Search Bar:* Instantly filters logged conversations by client name, query keyword, or response text.
    *   *Channel Filter Tabs:* Filters conversations by source: WhatsApp, Instagram, Facebook, or Manual inputs.
    *   *Sorted Cards List:* Displays customer names, timestamp, message previews, and first tags.
*   **Detail Panel:**
    *   Shows customer initials, name, and exact creation dates.
    *   Provides two message blocks: **Customer Inquiry** and **AI Generated Response** (presented in RTL alignment for Arabic).
    *   Displays channel type badges and custom metadata tags.
*   **CRUD Dialog Modals:**
    *   *Create Log:* Manual form to add client records, queries, AI suggestions, channels, and comma-separated tags.
    *   *Edit Details:* Modify client name, tags, or fine-tune generated response text.
    *   *Delete Log:* Prompts confirmation to delete conversation logs from the database.

### 6. Business Profile Setup (`app/dashboard/profile/page.tsx`)
Saves business parameters:
*   **Inputs:** Business Name, Industry, Location (Country/City), WhatsApp number, Social handles, Primary Language, Dialect preference, Brand tone, Target customers description, and core Business Description.
*   Persisted into the database so the AI remembers business context automatically.

---

## ⚙️ Backend API Handlers & Prompts

### 1. Post Generation (`/api/generate-post/route.ts`)
1.  **Auth & Quota Verification:** Uses Supabase client to verify session and counts current month's usage records. If user is on the Free plan and usage exceeds 10, returns `429 Too Many Requests`.
2.  **Context Aggregation:** Fetches details from the `business_profiles` table.
3.  **Prompt Compiler:** Assembles a structured system message injecting business details, target audience, topic, tone, length, and language requirements.
4.  **Provider Routing:** Checks the `AI_PROVIDER` environment variable (Gemini, Groq, OpenRouter, OpenAI, Ollama) and forwards the prompt.
5.  **Persistence:** Saves generated posts to the `posts` table and registers a record in `usage_logs`.

### 2. Message Reply Generation (`/api/generate-reply/route.ts`)
1.  **Context Aggregation:** Pulls business profile details.
2.  **Prompt Construction:** Asks the AI to generate exactly 3 replies separated by `---` with strict rules (concise, culturally appropriate, correct RTL text).
3.  **Parsing:** Splices the response text by `---` or numbered lines and returns them as a structured string array.
4.  **Logging:** Records transaction in `usage_logs`.

### 3. CRM Inbox Routes (`/api/conversations/route.ts` & `/api/conversations/[id]/route.ts`)
*   `GET /api/conversations`: Fetches saved database conversations for the authenticated user, supporting search parameters and channel filters. Falls back to mock structures if the database schema is not yet run.
*   `POST /api/conversations`: Inserts new records into the database `conversations` table.
*   `PATCH /api/conversations/[id]`: Updates details (customer name, message, replies, tags).
*   `DELETE /api/conversations/[id]`: Deletes conversation log.
