# Template Management Platform Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a premium SaaS Template Management Platform for Email, WhatsApp, and SMS templates — a polished, production-quality Next.js app that feels like "Linear meets a modern communication SaaS."

**Architecture:** Next.js 15 App Router, TypeScript, Tailwind CSS, shadcn/ui. State managed via React Context + useReducer for API-readiness. All route transitions via Framer Motion `AnimatePresence`. Monaco Editor loaded only on editor pages via `dynamic()`.

**Tech Stack:** Next.js 15, TypeScript, Tailwind CSS v3, shadcn/ui, Lucide React, Framer Motion, React Hook Form, Zod, Monaco Editor, DOMPurify, next-themes, Recharts (via shadcn chart), Sonner (toast)

**Spec:** `PRD.md` (project root)

## Global Constraints

- Next.js 15+ App Router ONLY — no pages/ directory
- TypeScript `strict: true` in tsconfig
- Font: Inter (body/UI) + JetBrains Mono (code editor) via `next/font/google`
- 8px spacing system — all spacing multiples of 8
- Colors: `#18181B` primary, `#FAFAFA` background, `#8B5CF6` accent (violet — more SaaS than pink)
- Tailwind CSS only — no inline styles, no CSS-in-JS
- All interactive animations via Framer Motion; `prefers-reduced-motion` honored
- Monaco Editor: dynamic import ONLY (`ssr: false`), never imported on non-editor pages
- ALL HTML rendered in preview MUST be sanitized with DOMPurify before injection
- localStorage for persistence — wrap in try/catch for SSR safety
- Zod for all form schemas; React Hook Form for all form state
- Lucide React for ALL icons — no emoji as UI elements
- Recharts (via shadcn chart) for dashboard distribution chart
- Sonner for toast notifications
- `next-themes` for dark/light mode

---

## File Map

```
app/
  layout.tsx                     Root layout: fonts, ThemeProvider, Toaster
  page.tsx                       Redirect → /login
  login/
    page.tsx                     Split login page
  (dashboard)/                   Route group — uses dashboard layout
    layout.tsx                   AppShell: Sidebar + Header + PageTransition wrapper
    page.tsx                     Redirect → /dashboard
    dashboard/
      page.tsx                   Dashboard overview
    email-templates/
      page.tsx                   Email list
      new/
        page.tsx                 Email editor (create)
      [id]/
        page.tsx                 Email editor (edit)
    whatsapp-templates/
      page.tsx                   WhatsApp list
      new/
        page.tsx                 WhatsApp editor (create)
      [id]/
        page.tsx                 WhatsApp editor (edit)
    sms-templates/
      page.tsx                   SMS list
      new/
        page.tsx                 SMS editor (create)
      [id]/
        page.tsx                 SMS editor (edit)

components/
  layout/
    AppShell.tsx                 Sidebar + Header layout wrapper
    Sidebar.tsx                  Nav sidebar with active state
    Header.tsx                   Top header: breadcrumb, search, theme toggle, avatar
    PageTransition.tsx           Framer Motion page wrapper
    MobileSidebar.tsx            Sheet drawer for mobile nav
  dashboard/
    MetricCard.tsx               Animated metric card with trend indicator
    TemplateDistributionChart.tsx Recharts donut/bar chart
    RecentTemplatesTable.tsx     Last 5 templates across all channels
  templates/
    TemplateTable.tsx            Shared table for all template types
    TemplateToolbar.tsx          Search + filter + sort + view toggle
    StatusBadge.tsx              Active/Draft/Archived pill badge
    ChannelBadge.tsx             EMAIL/WHATSAPP/SMS badge
    DeleteConfirmModal.tsx       Animated delete confirmation dialog
    DuplicateAction.tsx          Duplicate template logic
    EmptyState.tsx               No-templates empty state
  email-editor/
    EmailEditorPage.tsx          Full email editor page layout
    MonacoEditorWrapper.tsx      Dynamic Monaco import + toolbar
    EmailPreview.tsx             Sandboxed iframe live preview with device selector
    VariablePanel.tsx            Available variables with copy/insert
    EditorToolbar.tsx            Format/Copy/Reset toolbar
  whatsapp-editor/
    WhatsAppEditorPage.tsx       Full WA editor layout
    WhatsAppTextEditor.tsx       Textarea + variable insertion + char counter
    WhatsAppPreview.tsx          Realistic phone mockup (generic messaging UI)
  sms-editor/
    SMSEditorPage.tsx            Full SMS editor layout
    SMSTextEditor.tsx            Textarea + character counter + segment calculator
    SMSPreview.tsx               Generic SMS phone mockup
  ui/ (shadcn extensions)
    LoadingState.tsx             Skeleton loading variants
    SearchInput.tsx              Debounced search input
    ThemeToggle.tsx              Sun/Moon toggle using next-themes
    TooltipButton.tsx            Icon button with tooltip

lib/
  animations.ts                  Framer Motion variant library
  utils.ts                       cn(), formatDate(), truncate()
  sms-utils.ts                   calculateSMSSegments(), replaceVariables()
  validations/
    email-template.ts            Zod schema for email template form
    whatsapp-template.ts         Zod schema for WA template form
    sms-template.ts              Zod schema for SMS template form
  mock-data/
    email-templates.ts           5 email templates with full HTML content
    whatsapp-templates.ts        4 WA templates
    sms-templates.ts             4 SMS templates
  store/
    TemplateContext.tsx          React Context + useReducer store
    types.ts                     Shared TypeScript interfaces
```

---

## Task 1: Project Scaffold & Dependencies

**Files:**
- Create: `package.json` (via npx)
- Modify: `tsconfig.json`
- Create: `.env.local`
- Create: `next.config.ts`

- [ ] **Step 1: Scaffold Next.js 15**

```bash
cd "C:\Users\argfh\FE\template-mgmg-fe"
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir=false --import-alias="@/*" --yes
```

- [ ] **Step 2: Install all dependencies**

```bash
npm install framer-motion @monaco-editor/react dompurify react-hook-form @hookform/resolvers zod sonner next-themes recharts lucide-react clsx tailwind-merge
npm install -D @types/dompurify
```

- [ ] **Step 3: Install shadcn/ui and init**

```bash
npx shadcn@latest init
```
When prompted:
- Style: Default
- Base color: Zinc
- CSS variables: Yes

- [ ] **Step 4: Install shadcn components**

```bash
npx shadcn@latest add button input textarea badge card dialog dropdown-menu tabs table tooltip avatar breadcrumb separator skeleton sheet select
```

- [ ] **Step 5: Update tsconfig.json**

```json
{
  "compilerOptions": {
    "strict": true,
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,
    "forceConsistentCasingInFileNames": true,
    "noEmit": true,
    "incremental": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

- [ ] **Step 6: Update next.config.ts**

```typescript
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    optimizePackageImports: ['lucide-react', 'framer-motion'],
  },
}

export default nextConfig
```

- [ ] **Step 7: Visual verify** — run `npm run dev`, confirm Next.js default page loads at http://localhost:3000

---

## Task 2: Design System — Globals & Tailwind Config

**Files:**
- Modify: `app/globals.css`
- Modify: `tailwind.config.ts`

- [ ] **Step 1: Replace `app/globals.css`**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --background: 250 250 250;
    --foreground: 9 9 11;

    --card: 255 255 255;
    --card-foreground: 9 9 11;

    --popover: 255 255 255;
    --popover-foreground: 9 9 11;

    --primary: 24 24 27;
    --primary-foreground: 250 250 250;

    --secondary: 244 244 245;
    --secondary-foreground: 24 24 27;

    --muted: 244 244 245;
    --muted-foreground: 113 113 122;

    --accent: 139 92 246;
    --accent-foreground: 255 255 255;

    --destructive: 220 38 38;
    --destructive-foreground: 255 255 255;

    --border: 228 228 231;
    --input: 228 228 231;
    --ring: 139 92 246;

    --radius: 0.5rem;

    --sidebar-width: 240px;
    --header-height: 56px;
  }

  .dark {
    --background: 9 9 11;
    --foreground: 250 250 250;

    --card: 24 24 27;
    --card-foreground: 250 250 250;

    --popover: 24 24 27;
    --popover-foreground: 250 250 250;

    --primary: 250 250 250;
    --primary-foreground: 9 9 11;

    --secondary: 39 39 42;
    --secondary-foreground: 250 250 250;

    --muted: 39 39 42;
    --muted-foreground: 161 161 170;

    --accent: 139 92 246;
    --accent-foreground: 255 255 255;

    --destructive: 220 38 38;
    --destructive-foreground: 255 255 255;

    --border: 39 39 42;
    --input: 39 39 42;
    --ring: 139 92 246;
  }
}

@layer base {
  * {
    @apply border-border;
  }

  body {
    @apply bg-background text-foreground antialiased;
    font-feature-settings: "rlig" 1, "calt" 1;
  }

  html {
    scroll-behavior: smooth;
  }
}

@layer utilities {
  .sidebar-width {
    width: var(--sidebar-width);
  }
  .header-height {
    height: var(--header-height);
  }
  .content-offset {
    margin-left: var(--sidebar-width);
    padding-top: var(--header-height);
  }
}

/* Monaco Editor overrides */
.monaco-editor .margin {
  background-color: transparent !important;
}
```

- [ ] **Step 2: Update `tailwind.config.ts`**

```typescript
import type { Config } from 'tailwindcss'
import { fontFamily } from 'tailwindcss/defaultTheme'

const config: Config = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: { '2xl': '1400px' },
    },
    extend: {
      colors: {
        border: 'rgb(var(--border) / <alpha-value>)',
        input: 'rgb(var(--input) / <alpha-value>)',
        ring: 'rgb(var(--ring) / <alpha-value>)',
        background: 'rgb(var(--background) / <alpha-value>)',
        foreground: 'rgb(var(--foreground) / <alpha-value>)',
        primary: {
          DEFAULT: 'rgb(var(--primary) / <alpha-value>)',
          foreground: 'rgb(var(--primary-foreground) / <alpha-value>)',
        },
        secondary: {
          DEFAULT: 'rgb(var(--secondary) / <alpha-value>)',
          foreground: 'rgb(var(--secondary-foreground) / <alpha-value>)',
        },
        destructive: {
          DEFAULT: 'rgb(var(--destructive) / <alpha-value>)',
          foreground: 'rgb(var(--destructive-foreground) / <alpha-value>)',
        },
        muted: {
          DEFAULT: 'rgb(var(--muted) / <alpha-value>)',
          foreground: 'rgb(var(--muted-foreground) / <alpha-value>)',
        },
        accent: {
          DEFAULT: 'rgb(var(--accent) / <alpha-value>)',
          foreground: 'rgb(var(--accent-foreground) / <alpha-value>)',
        },
        card: {
          DEFAULT: 'rgb(var(--card) / <alpha-value>)',
          foreground: 'rgb(var(--card-foreground) / <alpha-value>)',
        },
        popover: {
          DEFAULT: 'rgb(var(--popover) / <alpha-value>)',
          foreground: 'rgb(var(--popover-foreground) / <alpha-value>)',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      fontFamily: {
        sans: ['var(--font-inter)', ...fontFamily.sans],
        mono: ['var(--font-jetbrains-mono)', ...fontFamily.mono],
      },
      spacing: {
        sidebar: 'var(--sidebar-width)',
        header: 'var(--header-height)',
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-out',
        'slide-up': 'slideUp 0.3s cubic-bezier(0.22, 1, 0.36, 1)',
        'skeleton-pulse': 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
}

export default config
```

- [ ] **Step 3: Visual verify** — `npm run dev`, confirm no Tailwind errors in console

---

## Task 3: TypeScript Types & Mock Data

**Files:**
- Create: `lib/store/types.ts`
- Create: `lib/mock-data/email-templates.ts`
- Create: `lib/mock-data/whatsapp-templates.ts`
- Create: `lib/mock-data/sms-templates.ts`
- Create: `lib/utils.ts`
- Create: `lib/sms-utils.ts`

- [ ] **Step 1: Create `lib/store/types.ts`**

```typescript
export type TemplateStatus = 'active' | 'draft' | 'archived'
export type TemplateChannel = 'email' | 'whatsapp' | 'sms'

export interface BaseTemplate {
  id: string
  name: string
  status: TemplateStatus
  channel: TemplateChannel
  createdAt: string
  updatedAt: string
  tags?: string[]
}

export interface EmailTemplate extends BaseTemplate {
  channel: 'email'
  subject: string
  htmlContent: string
  previewText?: string
  fromName?: string
  fromEmail?: string
}

export interface WhatsAppTemplate extends BaseTemplate {
  channel: 'whatsapp'
  category: 'marketing' | 'utility' | 'authentication'
  message: string
  variables: string[]
}

export interface SMSTemplate extends BaseTemplate {
  channel: 'sms'
  message: string
  characterCount: number
  segments: number
  variables: string[]
}

export type AnyTemplate = EmailTemplate | WhatsAppTemplate | SMSTemplate

export interface TemplatesState {
  emailTemplates: EmailTemplate[]
  whatsappTemplates: WhatsAppTemplate[]
  smsTemplates: SMSTemplate[]
}

export type TemplatesAction =
  | { type: 'ADD_EMAIL'; payload: EmailTemplate }
  | { type: 'UPDATE_EMAIL'; payload: EmailTemplate }
  | { type: 'DELETE_EMAIL'; payload: string }
  | { type: 'ADD_WHATSAPP'; payload: WhatsAppTemplate }
  | { type: 'UPDATE_WHATSAPP'; payload: WhatsAppTemplate }
  | { type: 'DELETE_WHATSAPP'; payload: string }
  | { type: 'ADD_SMS'; payload: SMSTemplate }
  | { type: 'UPDATE_SMS'; payload: SMSTemplate }
  | { type: 'DELETE_SMS'; payload: string }
  | { type: 'LOAD_STATE'; payload: TemplatesState }
```

- [ ] **Step 2: Create `lib/mock-data/email-templates.ts`**

```typescript
import { EmailTemplate } from '@/lib/store/types'

export const mockEmailTemplates: EmailTemplate[] = [
  {
    id: 'email-1',
    name: 'Welcome Email',
    channel: 'email',
    subject: 'Welcome to {{company}}! Get started today',
    fromName: 'Team {{company}}',
    fromEmail: 'noreply@example.com',
    previewText: 'Welcome aboard! Here is everything you need to get started.',
    htmlContent: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Welcome</title>
</head>
<body style="margin:0;padding:0;font-family:Inter,sans-serif;background:#f9f9f9;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9f9f9;padding:40px 0;">
    <tr><td>
      <table width="600" align="center" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
        <tr><td style="background:#18181b;padding:32px 40px;">
          <h1 style="color:#ffffff;margin:0;font-size:24px;font-weight:700;letter-spacing:-0.5px;">TemplateHub</h1>
        </td></tr>
        <tr><td style="padding:40px;">
          <h2 style="color:#18181b;font-size:28px;font-weight:700;margin:0 0 16px;letter-spacing:-0.5px;">Welcome, {{name}}!</h2>
          <p style="color:#52525b;font-size:16px;line-height:1.7;margin:0 0 24px;">Your account at <strong>{{company}}</strong> is ready. We are excited to have you on board.</p>
          <a href="{{cta_link}}" style="display:inline-block;background:#8b5cf6;color:#ffffff;text-decoration:none;padding:14px 28px;border-radius:6px;font-weight:600;font-size:15px;">Get Started →</a>
          <p style="color:#a1a1aa;font-size:14px;margin:32px 0 0;line-height:1.6;">If you have any questions, just reply to this email.</p>
        </td></tr>
        <tr><td style="padding:24px 40px;background:#f4f4f5;border-top:1px solid #e4e4e7;">
          <p style="color:#a1a1aa;font-size:13px;margin:0;">© 2024 {{company}}. All rights reserved.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    status: 'active',
    createdAt: '2024-01-15T08:00:00Z',
    updatedAt: '2024-03-10T14:22:00Z',
    tags: ['onboarding', 'transactional'],
  },
  {
    id: 'email-2',
    name: 'Password Reset',
    channel: 'email',
    subject: 'Reset your {{company}} password',
    fromName: 'Security Team',
    fromEmail: 'security@example.com',
    previewText: 'We received a request to reset your password.',
    htmlContent: `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><title>Password Reset</title></head>
<body style="margin:0;padding:0;font-family:Inter,sans-serif;background:#f9f9f9;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9f9f9;padding:40px 0;">
    <tr><td>
      <table width="600" align="center" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
        <tr><td style="background:#18181b;padding:32px 40px;">
          <h1 style="color:#ffffff;margin:0;font-size:24px;font-weight:700;">TemplateHub</h1>
        </td></tr>
        <tr><td style="padding:40px;">
          <h2 style="color:#18181b;font-size:24px;font-weight:700;margin:0 0 16px;">Reset your password</h2>
          <p style="color:#52525b;font-size:16px;line-height:1.7;margin:0 0 24px;">Hi {{name}}, we received a request to reset your password. Click the button below to choose a new one.</p>
          <a href="{{reset_link}}" style="display:inline-block;background:#dc2626;color:#ffffff;text-decoration:none;padding:14px 28px;border-radius:6px;font-weight:600;font-size:15px;">Reset Password</a>
          <p style="color:#a1a1aa;font-size:13px;margin:24px 0 0;">This link expires in 1 hour. If you did not request a reset, ignore this email.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    status: 'active',
    createdAt: '2024-01-20T09:00:00Z',
    updatedAt: '2024-03-08T11:00:00Z',
    tags: ['security', 'transactional'],
  },
  {
    id: 'email-3',
    name: 'Invoice Notification',
    channel: 'email',
    subject: 'Invoice #{{invoice_number}} — {{amount}} due',
    fromName: 'Billing Team',
    fromEmail: 'billing@example.com',
    previewText: 'Your invoice is ready for payment.',
    htmlContent: `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><title>Invoice</title></head>
<body style="margin:0;padding:0;font-family:Inter,sans-serif;background:#f9f9f9;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 0;background:#f9f9f9;">
    <tr><td>
      <table width="600" align="center" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:8px;overflow:hidden;">
        <tr><td style="padding:32px 40px;background:#18181b;">
          <h1 style="color:#fff;margin:0;font-size:24px;font-weight:700;">TemplateHub</h1>
        </td></tr>
        <tr><td style="padding:40px;">
          <h2 style="color:#18181b;margin:0 0 8px;font-size:22px;font-weight:700;">Invoice #{{invoice_number}}</h2>
          <p style="color:#52525b;margin:0 0 32px;">Hi {{name}}, please find your invoice details below.</p>
          <table width="100%" style="border:1px solid #e4e4e7;border-radius:6px;overflow:hidden;">
            <tr style="background:#f4f4f5;"><td style="padding:12px 16px;color:#71717a;font-size:13px;font-weight:600;">DESCRIPTION</td><td style="padding:12px 16px;color:#71717a;font-size:13px;font-weight:600;text-align:right;">AMOUNT</td></tr>
            <tr><td style="padding:16px;color:#18181b;">{{plan_name}} — {{billing_period}}</td><td style="padding:16px;color:#18181b;text-align:right;font-weight:600;">{{amount}}</td></tr>
          </table>
          <p style="margin:24px 0;color:#52525b;font-size:14px;">Due date: <strong>{{due_date}}</strong></p>
          <a href="{{payment_link}}" style="display:inline-block;background:#8b5cf6;color:#fff;text-decoration:none;padding:14px 28px;border-radius:6px;font-weight:600;">Pay Now</a>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    status: 'active',
    createdAt: '2024-02-01T08:00:00Z',
    updatedAt: '2024-03-12T09:30:00Z',
    tags: ['billing', 'transactional'],
  },
  {
    id: 'email-4',
    name: 'Account Verification',
    channel: 'email',
    subject: 'Verify your email address',
    fromName: 'Team {{company}}',
    fromEmail: 'noreply@example.com',
    previewText: 'Please verify your email to activate your account.',
    htmlContent: `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><title>Verify Email</title></head>
<body style="margin:0;padding:0;font-family:Inter,sans-serif;background:#f9f9f9;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 0;background:#f9f9f9;">
    <tr><td>
      <table width="600" align="center" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:8px;overflow:hidden;">
        <tr><td style="padding:32px 40px;background:#18181b;">
          <h1 style="color:#fff;margin:0;font-size:24px;font-weight:700;">TemplateHub</h1>
        </td></tr>
        <tr><td style="padding:40px;text-align:center;">
          <div style="width:64px;height:64px;background:#f0fdf4;border-radius:50%;margin:0 auto 24px;display:flex;align-items:center;justify-content:center;">
            <span style="font-size:28px;">✉</span>
          </div>
          <h2 style="color:#18181b;margin:0 0 16px;font-size:24px;font-weight:700;">Verify your email</h2>
          <p style="color:#52525b;font-size:16px;line-height:1.7;margin:0 0 8px;">Hi {{name}}, use the code below to verify your email address:</p>
          <div style="background:#f4f4f5;border-radius:8px;padding:24px;margin:24px 0;font-size:36px;font-weight:700;letter-spacing:12px;color:#18181b;font-family:monospace;">{{otp_code}}</div>
          <p style="color:#a1a1aa;font-size:13px;">This code expires in 15 minutes.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    status: 'draft',
    createdAt: '2024-02-10T10:00:00Z',
    updatedAt: '2024-02-10T10:00:00Z',
    tags: ['onboarding', 'verification'],
  },
  {
    id: 'email-5',
    name: 'Monthly Report',
    channel: 'email',
    subject: '{{month}} Report — {{company}}',
    fromName: 'Analytics Team',
    fromEmail: 'reports@example.com',
    previewText: 'Your monthly performance report is ready.',
    htmlContent: `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /><title>Monthly Report</title></head>
<body style="margin:0;padding:0;font-family:Inter,sans-serif;background:#f9f9f9;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 0;background:#f9f9f9;">
    <tr><td>
      <table width="600" align="center" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:8px;overflow:hidden;">
        <tr><td style="padding:32px 40px;background:#18181b;">
          <h1 style="color:#fff;margin:0;font-size:24px;font-weight:700;">TemplateHub</h1>
          <p style="color:#a1a1aa;margin:8px 0 0;font-size:14px;">{{month}} Performance Report</p>
        </td></tr>
        <tr><td style="padding:40px;">
          <h2 style="color:#18181b;margin:0 0 8px;font-size:22px;font-weight:700;">Hi {{name}},</h2>
          <p style="color:#52525b;margin:0 0 32px;line-height:1.7;">Here is your {{month}} summary.</p>
          <table width="100%" cellspacing="0" style="border-collapse:collapse;">
            <tr>
              <td style="padding:16px;background:#f4f4f5;border-radius:6px;text-align:center;width:33%;">
                <p style="font-size:28px;font-weight:700;color:#18181b;margin:0;">{{total_sent}}</p>
                <p style="color:#71717a;font-size:13px;margin:4px 0 0;">Emails Sent</p>
              </td>
              <td style="width:16px;"></td>
              <td style="padding:16px;background:#f4f4f5;border-radius:6px;text-align:center;width:33%;">
                <p style="font-size:28px;font-weight:700;color:#8b5cf6;margin:0;">{{open_rate}}%</p>
                <p style="color:#71717a;font-size:13px;margin:4px 0 0;">Open Rate</p>
              </td>
              <td style="width:16px;"></td>
              <td style="padding:16px;background:#f4f4f5;border-radius:6px;text-align:center;width:33%;">
                <p style="font-size:28px;font-weight:700;color:#22c55e;margin:0;">{{click_rate}}%</p>
                <p style="color:#71717a;font-size:13px;margin:4px 0 0;">Click Rate</p>
              </td>
            </tr>
          </table>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    status: 'archived',
    createdAt: '2024-01-05T08:00:00Z',
    updatedAt: '2024-01-31T23:59:00Z',
    tags: ['reporting', 'analytics'],
  },
]
```

- [ ] **Step 3: Create `lib/mock-data/whatsapp-templates.ts`**

```typescript
import { WhatsAppTemplate } from '@/lib/store/types'

export const mockWhatsAppTemplates: WhatsAppTemplate[] = [
  {
    id: 'wa-1',
    name: 'Order Confirmation',
    channel: 'whatsapp',
    category: 'utility',
    message: `Hello {{name}} 👋\n\nYour order *#{{order_id}}* has been confirmed!\n\n📦 *Items:* {{items}}\n💰 *Total:* {{amount}}\n🚚 *Estimated delivery:* {{delivery_date}}\n\nTrack your order: {{tracking_link}}\n\nThank you for shopping with us!`,
    variables: ['name', 'order_id', 'items', 'amount', 'delivery_date', 'tracking_link'],
    status: 'active',
    createdAt: '2024-01-15T08:00:00Z',
    updatedAt: '2024-03-10T14:22:00Z',
    tags: ['ecommerce', 'transactional'],
  },
  {
    id: 'wa-2',
    name: 'Payment Reminder',
    channel: 'whatsapp',
    category: 'utility',
    message: `Hi {{name}},\n\nThis is a gentle reminder that your invoice *#{{invoice_number}}* of *{{amount}}* is due on *{{due_date}}*.\n\nPay now to avoid late fees: {{payment_link}}\n\nQuestions? Reply to this message.`,
    variables: ['name', 'invoice_number', 'amount', 'due_date', 'payment_link'],
    status: 'active',
    createdAt: '2024-01-20T09:00:00Z',
    updatedAt: '2024-03-08T11:00:00Z',
    tags: ['billing'],
  },
  {
    id: 'wa-3',
    name: 'Delivery Update',
    channel: 'whatsapp',
    category: 'utility',
    message: `📦 *Delivery Update*\n\nHi {{name}}, your order *#{{order_id}}* is on its way!\n\nExpected delivery: *{{delivery_date}}*\nCarrier: {{carrier}}\nTracking: {{tracking_number}}\n\nTrack: {{tracking_link}}`,
    variables: ['name', 'order_id', 'delivery_date', 'carrier', 'tracking_number', 'tracking_link'],
    status: 'active',
    createdAt: '2024-02-01T08:00:00Z',
    updatedAt: '2024-03-12T09:30:00Z',
    tags: ['ecommerce', 'logistics'],
  },
  {
    id: 'wa-4',
    name: 'OTP Verification',
    channel: 'whatsapp',
    category: 'authentication',
    message: `Your {{company}} verification code is:\n\n*{{otp}}*\n\nThis code expires in {{minutes}} minutes. Do not share it with anyone.`,
    variables: ['company', 'otp', 'minutes'],
    status: 'active',
    createdAt: '2024-02-10T10:00:00Z',
    updatedAt: '2024-02-10T10:00:00Z',
    tags: ['security', 'authentication'],
  },
]
```

- [ ] **Step 4: Create `lib/mock-data/sms-templates.ts`**

```typescript
import { SMSTemplate } from '@/lib/store/types'

export const mockSMSTemplates: SMSTemplate[] = [
  {
    id: 'sms-1',
    name: 'OTP Verification',
    channel: 'sms',
    message: 'Your {{company}} verification code is {{otp}}. Valid for {{minutes}} minutes. Do not share.',
    characterCount: 82,
    segments: 1,
    variables: ['company', 'otp', 'minutes'],
    status: 'active',
    createdAt: '2024-01-15T08:00:00Z',
    updatedAt: '2024-03-10T14:22:00Z',
    tags: ['authentication'],
  },
  {
    id: 'sms-2',
    name: 'Payment Reminder',
    channel: 'sms',
    message: 'Hi {{name}}, your {{company}} invoice of {{amount}} is due {{due_date}}. Pay: {{link}}',
    characterCount: 89,
    segments: 1,
    variables: ['name', 'company', 'amount', 'due_date', 'link'],
    status: 'active',
    createdAt: '2024-01-20T09:00:00Z',
    updatedAt: '2024-03-08T11:00:00Z',
    tags: ['billing'],
  },
  {
    id: 'sms-3',
    name: 'Transaction Success',
    channel: 'sms',
    message: 'Payment confirmed! {{amount}} received on {{date}}. Ref: {{ref_number}}. Thank you, {{company}}.',
    characterCount: 93,
    segments: 1,
    variables: ['amount', 'date', 'ref_number', 'company'],
    status: 'active',
    createdAt: '2024-02-01T08:00:00Z',
    updatedAt: '2024-03-12T09:30:00Z',
    tags: ['payments'],
  },
  {
    id: 'sms-4',
    name: 'Delivery Notification',
    channel: 'sms',
    message: 'Your order {{order_id}} will be delivered on {{date}} between {{time_window}}. Track: {{link}}',
    characterCount: 95,
    segments: 1,
    variables: ['order_id', 'date', 'time_window', 'link'],
    status: 'draft',
    createdAt: '2024-02-10T10:00:00Z',
    updatedAt: '2024-02-10T10:00:00Z',
    tags: ['logistics'],
  },
]
```

- [ ] **Step 5: Create `lib/utils.ts`**

```typescript
import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString)
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

export function formatRelativeDate(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return `${diffDays} days ago`
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`
  return formatDate(dateString)
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str
  return str.slice(0, length) + '...'
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export function extractVariables(text: string): string[] {
  const regex = /\{\{(\w+)\}\}/g
  const matches: string[] = []
  let match
  while ((match = regex.exec(text)) !== null) {
    if (!matches.includes(match[1])) {
      matches.push(match[1])
    }
  }
  return matches
}
```

- [ ] **Step 6: Create `lib/sms-utils.ts`**

```typescript
const GSM7_CHARSET = /^[ -~\n\r\t]*$/
const GSM7_MAX_SINGLE = 160
const GSM7_MAX_MULTI = 153
const UCS2_MAX_SINGLE = 70
const UCS2_MAX_MULTI = 67

export function isGSM7(text: string): boolean {
  return GSM7_CHARSET.test(text)
}

export function calculateSMSSegments(text: string): { segments: number; characterCount: number; isUnicode: boolean } {
  const characterCount = text.length
  const isUnicode = !isGSM7(text)
  const maxSingle = isUnicode ? UCS2_MAX_SINGLE : GSM7_MAX_SINGLE
  const maxMulti = isUnicode ? UCS2_MAX_MULTI : GSM7_MAX_MULTI

  let segments: number
  if (characterCount === 0) {
    segments = 0
  } else if (characterCount <= maxSingle) {
    segments = 1
  } else {
    segments = Math.ceil(characterCount / maxMulti)
  }

  return { segments, characterCount, isUnicode }
}

export function replaceVariables(template: string, values: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key) => values[key] ?? match)
}
```

---

## Task 4: Animation Variants

**Files:**
- Create: `lib/animations.ts`

- [ ] **Step 1: Create `lib/animations.ts`**

```typescript
import { Variants } from 'framer-motion'

export const pageVariants: Variants = {
  initial: { opacity: 0, y: 8 },
  enter: { opacity: 1, y: 0, transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] } },
  exit: { opacity: 0, y: -4, transition: { duration: 0.15, ease: [0.22, 1, 0.36, 1] } },
}

export const fadeIn: Variants = {
  initial: { opacity: 0 },
  enter: { opacity: 1, transition: { duration: 0.2, ease: 'easeOut' } },
  exit: { opacity: 0, transition: { duration: 0.15, ease: 'easeIn' } },
}

export const slideUp: Variants = {
  initial: { opacity: 0, y: 16 },
  enter: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.2, ease: 'easeIn' } },
}

export const scaleIn: Variants = {
  initial: { opacity: 0, scale: 0.95 },
  enter: { opacity: 1, scale: 1, transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] } },
  exit: { opacity: 0, scale: 0.95, transition: { duration: 0.15, ease: 'easeIn' } },
}

export const staggerContainer: Variants = {
  initial: {},
  enter: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } },
}

export const staggerItem: Variants = {
  initial: { opacity: 0, y: 12 },
  enter: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] } },
}

export const modalVariants: Variants = {
  initial: { opacity: 0, scale: 0.95, y: 8 },
  enter: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] } },
  exit: { opacity: 0, scale: 0.95, y: 8, transition: { duration: 0.15, ease: 'easeIn' } },
}

export const overlayVariants: Variants = {
  initial: { opacity: 0 },
  enter: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.15 } },
}

export const sidebarVariants: Variants = {
  open: { x: 0, transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] } },
  closed: { x: '-100%', transition: { duration: 0.25, ease: 'easeIn' } },
}

export const dropdownVariants: Variants = {
  initial: { opacity: 0, y: -4, scale: 0.97 },
  enter: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.15, ease: [0.22, 1, 0.36, 1] } },
  exit: { opacity: 0, y: -4, scale: 0.97, transition: { duration: 0.1, ease: 'easeIn' } },
}
```

---

## Task 5: Template Store (Context + useReducer)

**Files:**
- Create: `lib/store/TemplateContext.tsx`

- [ ] **Step 1: Create `lib/store/TemplateContext.tsx`**

```typescript
'use client'

import { createContext, useContext, useReducer, useEffect, ReactNode } from 'react'
import { TemplatesState, TemplatesAction, EmailTemplate, WhatsAppTemplate, SMSTemplate } from './types'
import { mockEmailTemplates } from '@/lib/mock-data/email-templates'
import { mockWhatsAppTemplates } from '@/lib/mock-data/whatsapp-templates'
import { mockSMSTemplates } from '@/lib/mock-data/sms-templates'

const STORAGE_KEY = 'template-mgmt-state'

const initialState: TemplatesState = {
  emailTemplates: mockEmailTemplates,
  whatsappTemplates: mockWhatsAppTemplates,
  smsTemplates: mockSMSTemplates,
}

function loadFromStorage(): TemplatesState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {}
  return initialState
}

function saveToStorage(state: TemplatesState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {}
}

function reducer(state: TemplatesState, action: TemplatesAction): TemplatesState {
  switch (action.type) {
    case 'LOAD_STATE': return action.payload
    case 'ADD_EMAIL': return { ...state, emailTemplates: [action.payload, ...state.emailTemplates] }
    case 'UPDATE_EMAIL': return { ...state, emailTemplates: state.emailTemplates.map(t => t.id === action.payload.id ? action.payload : t) }
    case 'DELETE_EMAIL': return { ...state, emailTemplates: state.emailTemplates.filter(t => t.id !== action.payload) }
    case 'ADD_WHATSAPP': return { ...state, whatsappTemplates: [action.payload, ...state.whatsappTemplates] }
    case 'UPDATE_WHATSAPP': return { ...state, whatsappTemplates: state.whatsappTemplates.map(t => t.id === action.payload.id ? action.payload : t) }
    case 'DELETE_WHATSAPP': return { ...state, whatsappTemplates: state.whatsappTemplates.filter(t => t.id !== action.payload) }
    case 'ADD_SMS': return { ...state, smsTemplates: [action.payload, ...state.smsTemplates] }
    case 'UPDATE_SMS': return { ...state, smsTemplates: state.smsTemplates.map(t => t.id === action.payload.id ? action.payload : t) }
    case 'DELETE_SMS': return { ...state, smsTemplates: state.smsTemplates.filter(t => t.id !== action.payload) }
    default: return state
  }
}

interface TemplateContextValue {
  state: TemplatesState
  dispatch: React.Dispatch<TemplatesAction>
  allTemplates: (EmailTemplate | WhatsAppTemplate | SMSTemplate)[]
}

const TemplateContext = createContext<TemplateContextValue | null>(null)

export function TemplateProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState)

  useEffect(() => {
    dispatch({ type: 'LOAD_STATE', payload: loadFromStorage() })
  }, [])

  useEffect(() => {
    saveToStorage(state)
  }, [state])

  const allTemplates = [
    ...state.emailTemplates,
    ...state.whatsappTemplates,
    ...state.smsTemplates,
  ].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())

  return (
    <TemplateContext.Provider value={{ state, dispatch, allTemplates }}>
      {children}
    </TemplateContext.Provider>
  )
}

export function useTemplates() {
  const ctx = useContext(TemplateContext)
  if (!ctx) throw new Error('useTemplates must be used inside TemplateProvider')
  return ctx
}
```

---

## Task 6: Root Layout + Providers

**Files:**
- Modify: `app/layout.tsx`
- Create: `app/page.tsx`
- Create: `components/layout/PageTransition.tsx`
- Create: `components/ui/ThemeToggle.tsx`

- [ ] **Step 1: Update `app/layout.tsx`**

```typescript
import type { Metadata } from 'next'
import { Inter, JetBrains_Mono } from 'next/font/google'
import { ThemeProvider } from 'next-themes'
import { Toaster } from 'sonner'
import { TemplateProvider } from '@/lib/store/TemplateContext'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'TemplateHub — Communication Template Management',
  description: 'Manage your email, WhatsApp, and SMS templates in one place.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${jetbrainsMono.variable} font-sans`}>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
          <TemplateProvider>
            {children}
            <Toaster
              position="bottom-right"
              toastOptions={{
                classNames: {
                  toast: 'font-sans text-sm',
                },
              }}
              richColors
            />
          </TemplateProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
```

- [ ] **Step 2: Create `app/page.tsx`**

```typescript
import { redirect } from 'next/navigation'

export default function RootPage() {
  redirect('/login')
}
```

- [ ] **Step 3: Create `components/layout/PageTransition.tsx`**

```typescript
'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { pageVariants } from '@/lib/animations'
import { usePathname } from 'next/navigation'

interface PageTransitionProps {
  children: React.ReactNode
}

export function PageTransition({ children }: PageTransitionProps) {
  const pathname = usePathname()

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={pathname}
        variants={pageVariants}
        initial="initial"
        animate="enter"
        exit="exit"
        className="h-full"
      >
        {children}
      </motion.div>
    </AnimatePresence>
  )
}
```

- [ ] **Step 4: Create `components/ui/ThemeToggle.tsx`**

```typescript
'use client'

import { useTheme } from 'next-themes'
import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useEffect, useState } from 'react'

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => setMounted(true), [])
  if (!mounted) return <Button variant="ghost" size="icon" className="h-8 w-8" />

  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-8 w-8 text-muted-foreground hover:text-foreground"
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      aria-label="Toggle theme"
    >
      {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  )
}
```

---

## Task 7: Login Page

**Files:**
- Create: `app/login/page.tsx`

- [ ] **Step 1: Create `app/login/page.tsx`**

```typescript
'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { Mail, Lock, LayoutTemplate, ArrowRight, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { toast } from 'sonner'
import { staggerContainer, staggerItem, slideUp } from '@/lib/animations'

const loginSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  remember: z.boolean().optional(),
})
type LoginForm = z.infer<typeof loginSchema>

const features = [
  { icon: Mail, label: 'Email Templates', description: 'Design rich HTML emails' },
  { icon: Zap, label: 'WhatsApp Templates', description: 'Create compliant WA messages' },
  { icon: LayoutTemplate, label: 'SMS Templates', description: 'Manage SMS campaigns' },
]

export default function LoginPage() {
  const router = useRouter()
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = async (data: LoginForm) => {
    await new Promise(r => setTimeout(r, 800))
    if (data.email && data.password) {
      toast.success('Welcome back!')
      router.push('/dashboard')
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Left — brand panel */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="hidden lg:flex lg:w-[52%] bg-[#18181b] relative overflow-hidden flex-col justify-between p-12"
      >
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="absolute rounded-full border border-white"
              style={{
                width: `${(i + 1) * 120}px`,
                height: `${(i + 1) * 120}px`,
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
              }}
            />
          ))}
        </div>

        <div className="relative z-10">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-violet-500 flex items-center justify-center">
              <LayoutTemplate className="h-4 w-4 text-white" />
            </div>
            <span className="text-white font-semibold text-lg tracking-tight">TemplateHub</span>
          </div>
        </div>

        <div className="relative z-10 flex-1 flex flex-col justify-center">
          <motion.div variants={staggerContainer} initial="initial" animate="enter">
            <motion.h2 variants={staggerItem} className="text-4xl font-bold text-white tracking-tight leading-tight mb-4">
              One platform for all your communication templates.
            </motion.h2>
            <motion.p variants={staggerItem} className="text-zinc-400 text-lg leading-relaxed mb-12">
              Create, manage, and deploy email, WhatsApp, and SMS templates from a single, elegant workspace.
            </motion.p>
            <div className="space-y-4">
              {features.map((feature, i) => (
                <motion.div key={feature.label} variants={staggerItem} className="flex items-center gap-4">
                  <div className="h-9 w-9 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0">
                    <feature.icon className="h-4 w-4 text-violet-400" />
                  </div>
                  <div>
                    <p className="text-white font-medium text-sm">{feature.label}</p>
                    <p className="text-zinc-500 text-sm">{feature.description}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.4 }}
          className="relative z-10 text-zinc-600 text-sm"
        >
          © 2024 TemplateHub. All rights reserved.
        </motion.p>
      </motion.div>

      {/* Right — login form */}
      <motion.div
        variants={slideUp}
        initial="initial"
        animate="enter"
        className="flex-1 flex items-center justify-center p-8 bg-background"
      >
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="h-7 w-7 rounded-lg bg-violet-500 flex items-center justify-center">
              <LayoutTemplate className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="font-semibold tracking-tight">TemplateHub</span>
          </div>

          <div className="mb-8">
            <h1 className="text-2xl font-bold tracking-tight text-foreground mb-1.5">Sign in to your account</h1>
            <p className="text-muted-foreground text-sm">Enter your credentials to continue.</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm font-medium">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  className="pl-9 h-10"
                  {...register('email')}
                />
              </div>
              {errors.email && <p className="text-destructive text-xs">{errors.email.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-sm font-medium">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  className="pl-9 h-10"
                  {...register('password')}
                />
              </div>
              {errors.password && <p className="text-destructive text-xs">{errors.password.message}</p>}
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Checkbox id="remember" {...register('remember')} />
                <Label htmlFor="remember" className="text-sm text-muted-foreground font-normal cursor-pointer">Remember me</Label>
              </div>
              <button type="button" className="text-sm text-accent hover:underline font-medium">Forgot password?</button>
            </div>

            <Button type="submit" className="w-full h-10 bg-violet-600 hover:bg-violet-700 text-white" disabled={isSubmitting}>
              {isSubmitting ? (
                <span className="flex items-center gap-2"><span className="animate-spin h-4 w-4 border-2 border-white/30 border-t-white rounded-full" />Signing in...</span>
              ) : (
                <span className="flex items-center gap-2">Sign In <ArrowRight className="h-4 w-4" /></span>
              )}
            </Button>

            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">Or continue with</span>
              </div>
            </div>

            <Button type="button" variant="outline" className="w-full h-10 gap-2">
              <svg className="h-4 w-4" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              Continue with Google
            </Button>
          </form>

          <p className="text-center text-xs text-muted-foreground mt-8">
            Use any email + password (6+ chars) to sign in to the demo.
          </p>
        </div>
      </motion.div>
    </div>
  )
}
```

---

## Task 8: App Shell — Sidebar + Header

**Files:**
- Create: `app/(dashboard)/layout.tsx`
- Create: `components/layout/Sidebar.tsx`
- Create: `components/layout/Header.tsx`
- Create: `components/layout/MobileSidebar.tsx`
- Create: `components/ui/SearchInput.tsx`

- [ ] **Step 1: Create `app/(dashboard)/layout.tsx`**

```typescript
import { Sidebar } from '@/components/layout/Sidebar'
import { Header } from '@/components/layout/Header'
import { PageTransition } from '@/components/layout/PageTransition'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 lg:ml-[240px]">
        <Header />
        <main className="flex-1 pt-[56px] overflow-auto">
          <PageTransition>
            <div className="p-6 lg:p-8 max-w-[1400px] mx-auto">
              {children}
            </div>
          </PageTransition>
        </main>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Create `components/layout/Sidebar.tsx`**

```typescript
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Mail, MessageCircle, Smartphone, LayoutTemplate, Settings, LogOut, User } from 'lucide-react'
import { cn } from '@/lib/utils'
import { motion } from 'framer-motion'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/email-templates', label: 'Email Templates', icon: Mail },
  { href: '/whatsapp-templates', label: 'WhatsApp', icon: MessageCircle },
  { href: '/sms-templates', label: 'SMS Templates', icon: Smartphone },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden lg:flex flex-col w-[240px] bg-card border-r border-border">
      {/* Logo */}
      <div className="h-[56px] flex items-center px-5 border-b border-border flex-shrink-0">
        <Link href="/dashboard" className="flex items-center gap-2.5 group">
          <div className="h-7 w-7 rounded-lg bg-violet-500 flex items-center justify-center transition-transform group-hover:scale-105">
            <LayoutTemplate className="h-3.5 w-3.5 text-white" />
          </div>
          <div>
            <p className="font-semibold text-sm tracking-tight leading-none">TemplateHub</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">Workspace</p>
          </div>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        <p className="px-2 text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">Main</p>
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'relative flex items-center gap-3 px-2.5 py-2 rounded-md text-sm font-medium transition-colors duration-150',
                isActive
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="sidebar-active"
                  className="absolute inset-0 bg-muted rounded-md"
                  transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                />
              )}
              <item.icon className={cn('h-4 w-4 relative z-10 flex-shrink-0', isActive && 'text-violet-600 dark:text-violet-400')} />
              <span className="relative z-10">{item.label}</span>
              {isActive && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-4 bg-violet-500 rounded-full" />
              )}
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="px-3 pb-4 space-y-1 border-t border-border pt-3">
        <Link href="#" className="flex items-center gap-3 px-2.5 py-2 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors">
          <Settings className="h-4 w-4" />
          Settings
        </Link>
        <Separator className="my-2" />
        <div className="flex items-center gap-3 px-2.5 py-2">
          <Avatar className="h-7 w-7">
            <AvatarFallback className="text-xs bg-violet-100 text-violet-700 dark:bg-violet-900 dark:text-violet-300">AD</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">Admin User</p>
            <p className="text-xs text-muted-foreground truncate">admin@example.com</p>
          </div>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent><p>Sign out</p></TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>
    </aside>
  )
}
```

- [ ] **Step 3: Create `components/layout/Header.tsx`**

```typescript
'use client'

import { usePathname } from 'next/navigation'
import { Bell, Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { MobileSidebar } from './MobileSidebar'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'

function getBreadcrumbs(pathname: string) {
  const segments = pathname.split('/').filter(Boolean)
  const map: Record<string, string> = {
    dashboard: 'Dashboard',
    'email-templates': 'Email Templates',
    'whatsapp-templates': 'WhatsApp Templates',
    'sms-templates': 'SMS Templates',
    new: 'New',
  }
  return segments.map((seg, i) => ({
    label: map[seg] ?? (seg.match(/^[a-z0-9-]+$/i) ? 'Edit' : seg),
    href: '/' + segments.slice(0, i + 1).join('/'),
    isLast: i === segments.length - 1,
  }))
}

export function Header() {
  const pathname = usePathname()
  const crumbs = getBreadcrumbs(pathname)

  return (
    <header className="fixed top-0 right-0 left-0 lg:left-[240px] z-30 h-[56px] flex items-center justify-between px-4 lg:px-6 bg-background/90 backdrop-blur-sm border-b border-border">
      <div className="flex items-center gap-3">
        <MobileSidebar />
        <Breadcrumb>
          <BreadcrumbList>
            {crumbs.map((crumb, i) => (
              <BreadcrumbItem key={crumb.href}>
                {i > 0 && <BreadcrumbSeparator />}
                {crumb.isLast ? (
                  <BreadcrumbPage className="text-foreground font-medium text-sm">{crumb.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink href={crumb.href} className="text-muted-foreground hover:text-foreground text-sm">{crumb.label}</BreadcrumbLink>
                )}
              </BreadcrumbItem>
            ))}
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <div className="flex items-center gap-1">
        <ThemeToggle />
        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground relative" aria-label="Notifications">
          <Bell className="h-4 w-4" />
          <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-violet-500" />
        </Button>
        <Avatar className="h-7 w-7 ml-1 cursor-pointer">
          <AvatarFallback className="text-xs bg-violet-100 text-violet-700 dark:bg-violet-900 dark:text-violet-300">AD</AvatarFallback>
        </Avatar>
      </div>
    </header>
  )
}
```

- [ ] **Step 4: Create `components/layout/MobileSidebar.tsx`**

```typescript
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, LayoutDashboard, Mail, MessageCircle, Smartphone, LayoutTemplate } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/email-templates', label: 'Email Templates', icon: Mail },
  { href: '/whatsapp-templates', label: 'WhatsApp', icon: MessageCircle },
  { href: '/sms-templates', label: 'SMS Templates', icon: Smartphone },
]

export function MobileSidebar() {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8 lg:hidden">
          <Menu className="h-4 w-4" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[240px] p-0">
        <div className="h-[56px] flex items-center px-5 border-b border-border">
          <div className="flex items-center gap-2.5">
            <div className="h-7 w-7 rounded-lg bg-violet-500 flex items-center justify-center">
              <LayoutTemplate className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="font-semibold text-sm tracking-tight">TemplateHub</span>
          </div>
        </div>
        <nav className="px-3 py-4 space-y-0.5">
          {navItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`)
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  'flex items-center gap-3 px-2.5 py-2 rounded-md text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-muted text-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                )}
              >
                <item.icon className={cn('h-4 w-4', isActive && 'text-violet-600')} />
                {item.label}
              </Link>
            )
          })}
        </nav>
      </SheetContent>
    </Sheet>
  )
}
```

- [ ] **Step 5: Create `app/(dashboard)/page.tsx`** (redirect to /dashboard)

```typescript
import { redirect } from 'next/navigation'
export default function DashboardRoot() { redirect('/dashboard') }
```

- [ ] **Step 6: Visual verify** — run `npm run dev`, navigate to http://localhost:3000 → should redirect to /login → sign in → see dashboard shell with sidebar

---

## Task 9: Dashboard Page

**Files:**
- Create: `app/(dashboard)/dashboard/page.tsx`
- Create: `components/dashboard/MetricCard.tsx`
- Create: `components/dashboard/TemplateDistributionChart.tsx`
- Create: `components/dashboard/RecentTemplatesTable.tsx`

- [ ] **Step 1: Create `components/dashboard/MetricCard.tsx`**

```typescript
'use client'

import { motion } from 'framer-motion'
import { staggerItem } from '@/lib/animations'
import { TrendingUp, TrendingDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { LucideIcon } from 'lucide-react'

interface MetricCardProps {
  label: string
  value: number
  trend?: number
  icon: LucideIcon
  iconColor?: string
  iconBg?: string
}

export function MetricCard({ label, value, trend, icon: Icon, iconColor = 'text-violet-600', iconBg = 'bg-violet-50 dark:bg-violet-900/20' }: MetricCardProps) {
  const isPositive = trend !== undefined && trend >= 0

  return (
    <motion.div
      variants={staggerItem}
      className="bg-card border border-border rounded-xl p-5 flex items-start justify-between hover:border-border/80 hover:shadow-sm transition-all duration-200 cursor-default"
    >
      <div>
        <p className="text-sm text-muted-foreground mb-3">{label}</p>
        <p className="text-3xl font-bold tracking-tight text-foreground">{value}</p>
        {trend !== undefined && (
          <div className={cn('flex items-center gap-1 mt-1.5 text-xs font-medium', isPositive ? 'text-emerald-600' : 'text-red-500')}>
            {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
            <span>{Math.abs(trend)}% this month</span>
          </div>
        )}
      </div>
      <div className={cn('h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0', iconBg)}>
        <Icon className={cn('h-4 w-4', iconColor)} />
      </div>
    </motion.div>
  )
}
```

- [ ] **Step 2: Create `components/dashboard/TemplateDistributionChart.tsx`**

```typescript
'use client'

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts'

interface DistributionChartProps {
  email: number
  whatsapp: number
  sms: number
}

const COLORS = ['#8b5cf6', '#3b82f6', '#10b981']

export function TemplateDistributionChart({ email, whatsapp, sms }: DistributionChartProps) {
  const data = [
    { name: 'Email', value: email },
    { name: 'WhatsApp', value: whatsapp },
    { name: 'SMS', value: sms },
  ]

  return (
    <div className="h-[200px]">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={80}
            paddingAngle={3}
            dataKey="value"
            strokeWidth={0}
          >
            {data.map((_, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              background: 'hsl(var(--card))',
              border: '1px solid hsl(var(--border))',
              borderRadius: '8px',
              fontSize: '12px',
            }}
          />
          <Legend
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}
```

- [ ] **Step 3: Create `components/dashboard/RecentTemplatesTable.tsx`**

```typescript
'use client'

import Link from 'next/link'
import { AnyTemplate } from '@/lib/store/types'
import { StatusBadge } from '@/components/templates/StatusBadge'
import { ChannelBadge } from '@/components/templates/ChannelBadge'
import { formatRelativeDate } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ExternalLink } from 'lucide-react'

interface RecentTemplatesTableProps {
  templates: AnyTemplate[]
}

function getEditHref(template: AnyTemplate) {
  return `/${template.channel === 'email' ? 'email' : template.channel === 'whatsapp' ? 'whatsapp' : 'sms'}-templates/${template.id}`
}

export function RecentTemplatesTable({ templates }: RecentTemplatesTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border">
            <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">Name</th>
            <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">Channel</th>
            <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">Status</th>
            <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">Updated</th>
            <th className="py-3 px-4"></th>
          </tr>
        </thead>
        <tbody>
          {templates.map((template) => (
            <tr key={template.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors group">
              <td className="py-3 px-4 font-medium text-foreground">{template.name}</td>
              <td className="py-3 px-4"><ChannelBadge channel={template.channel} /></td>
              <td className="py-3 px-4"><StatusBadge status={template.status} /></td>
              <td className="py-3 px-4 text-muted-foreground">{formatRelativeDate(template.updatedAt)}</td>
              <td className="py-3 px-4">
                <Button variant="ghost" size="sm" className="h-7 opacity-0 group-hover:opacity-100 transition-opacity" asChild>
                  <Link href={getEditHref(template)}>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
```

- [ ] **Step 4: Create shared badge components**

Create `components/templates/StatusBadge.tsx`:
```typescript
import { TemplateStatus } from '@/lib/store/types'
import { cn } from '@/lib/utils'

const styles: Record<TemplateStatus, string> = {
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800',
  draft: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800',
  archived: 'bg-zinc-50 text-zinc-500 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700',
}
const labels: Record<TemplateStatus, string> = {
  active: 'Active', draft: 'Draft', archived: 'Archived',
}

export function StatusBadge({ status }: { status: TemplateStatus }) {
  return (
    <span className={cn('inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border', styles[status])}>
      <span className={cn('mr-1.5 h-1.5 w-1.5 rounded-full', {
        'bg-emerald-500': status === 'active',
        'bg-amber-500': status === 'draft',
        'bg-zinc-400': status === 'archived',
      })} />
      {labels[status]}
    </span>
  )
}
```

Create `components/templates/ChannelBadge.tsx`:
```typescript
import { TemplateChannel } from '@/lib/store/types'
import { cn } from '@/lib/utils'

const styles: Record<TemplateChannel, string> = {
  email: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-900/20 dark:text-violet-400 dark:border-violet-800',
  whatsapp: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800',
  sms: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800',
}
const labels: Record<TemplateChannel, string> = {
  email: 'EMAIL', whatsapp: 'WHATSAPP', sms: 'SMS',
}

export function ChannelBadge({ channel }: { channel: TemplateChannel }) {
  return (
    <span className={cn('inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wider border', styles[channel])}>
      {labels[channel]}
    </span>
  )
}
```

- [ ] **Step 5: Create `app/(dashboard)/dashboard/page.tsx`**

```typescript
'use client'

import { motion } from 'framer-motion'
import { Mail, MessageCircle, Smartphone, LayoutTemplate } from 'lucide-react'
import { MetricCard } from '@/components/dashboard/MetricCard'
import { TemplateDistributionChart } from '@/components/dashboard/TemplateDistributionChart'
import { RecentTemplatesTable } from '@/components/dashboard/RecentTemplatesTable'
import { useTemplates } from '@/lib/store/TemplateContext'
import { staggerContainer } from '@/lib/animations'

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export default function DashboardPage() {
  const { state, allTemplates } = useTemplates()
  const emailCount = state.emailTemplates.length
  const waCount = state.whatsappTemplates.length
  const smsCount = state.smsTemplates.length
  const total = emailCount + waCount + smsCount

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">{getGreeting()}, Admin.</h1>
        <p className="text-muted-foreground mt-1">Manage and monitor your communication templates from one place.</p>
      </div>

      {/* Metrics */}
      <motion.div
        variants={staggerContainer}
        initial="initial"
        animate="enter"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <MetricCard label="Total Templates" value={total} trend={12} icon={LayoutTemplate} />
        <MetricCard label="Email Templates" value={emailCount} trend={8} icon={Mail} iconColor="text-violet-600" iconBg="bg-violet-50 dark:bg-violet-900/20" />
        <MetricCard label="WhatsApp Templates" value={waCount} trend={5} icon={MessageCircle} iconColor="text-green-600" iconBg="bg-green-50 dark:bg-green-900/20" />
        <MetricCard label="SMS Templates" value={smsCount} trend={-2} icon={Smartphone} iconColor="text-blue-600" iconBg="bg-blue-50 dark:bg-blue-900/20" />
      </motion.div>

      {/* Overview section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-card border border-border rounded-xl p-6">
          <h2 className="text-base font-semibold mb-1">Template Distribution</h2>
          <p className="text-xs text-muted-foreground mb-4">Across all channels</p>
          <TemplateDistributionChart email={emailCount} whatsapp={waCount} sms={smsCount} />
        </div>

        <div className="lg:col-span-2 bg-card border border-border rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold">Recent Templates</h2>
              <p className="text-xs text-muted-foreground">Latest activity across all channels</p>
            </div>
          </div>
          <RecentTemplatesTable templates={allTemplates.slice(0, 5)} />
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 6: Visual verify** — dashboard page shows 4 metric cards, donut chart, and recent templates table

---

## Task 10: Shared Template List Components

**Files:**
- Create: `components/templates/TemplateTable.tsx`
- Create: `components/templates/TemplateToolbar.tsx`
- Create: `components/templates/DeleteConfirmModal.tsx`
- Create: `components/templates/EmptyState.tsx`
- Create: `components/ui/LoadingState.tsx`

- [ ] **Step 1: Create `components/templates/TemplateToolbar.tsx`**

```typescript
'use client'

import { Search, Filter, SlidersHorizontal, LayoutGrid, List } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { TemplateStatus } from '@/lib/store/types'
import { cn } from '@/lib/utils'

interface TemplateToolbarProps {
  search: string
  onSearchChange: (v: string) => void
  statusFilter: TemplateStatus | 'all'
  onStatusFilterChange: (v: TemplateStatus | 'all') => void
  sortBy: 'updatedAt' | 'name'
  onSortByChange: (v: 'updatedAt' | 'name') => void
  view: 'table' | 'grid'
  onViewChange: (v: 'table' | 'grid') => void
  count: number
}

export function TemplateToolbar({
  search, onSearchChange, statusFilter, onStatusFilterChange,
  sortBy, onSortByChange, view, onViewChange, count,
}: TemplateToolbarProps) {
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
      <div className="relative flex-1 max-w-xs">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        <Input
          placeholder="Search templates..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-8 h-8 text-sm"
        />
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        <Select value={statusFilter} onValueChange={onStatusFilterChange as (v: string) => void}>
          <SelectTrigger className="h-8 w-32 text-xs">
            <Filter className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="archived">Archived</SelectItem>
          </SelectContent>
        </Select>

        <Select value={sortBy} onValueChange={onSortByChange as (v: string) => void}>
          <SelectTrigger className="h-8 w-36 text-xs">
            <SlidersHorizontal className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="updatedAt">Last Updated</SelectItem>
            <SelectItem value="name">Name</SelectItem>
          </SelectContent>
        </Select>

        <div className="flex items-center border border-border rounded-md overflow-hidden">
          <button
            onClick={() => onViewChange('table')}
            className={cn('h-8 w-8 flex items-center justify-center transition-colors', view === 'table' ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground')}
            aria-label="Table view"
          >
            <List className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => onViewChange('grid')}
            className={cn('h-8 w-8 flex items-center justify-center transition-colors', view === 'grid' ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground')}
            aria-label="Grid view"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      <p className="text-xs text-muted-foreground sm:ml-auto">{count} template{count !== 1 ? 's' : ''}</p>
    </div>
  )
}
```

- [ ] **Step 2: Create `components/templates/DeleteConfirmModal.tsx`**

```typescript
'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Trash2 } from 'lucide-react'
import { modalVariants } from '@/lib/animations'

interface DeleteConfirmModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  templateName: string
  onConfirm: () => void
  isLoading?: boolean
}

export function DeleteConfirmModal({ open, onOpenChange, templateName, onConfirm, isLoading }: DeleteConfirmModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-destructive/10 flex items-center justify-center">
            <Trash2 className="h-5 w-5 text-destructive" />
          </div>
          <DialogTitle className="text-center">Delete template?</DialogTitle>
          <DialogDescription className="text-center">
            <strong className="text-foreground">"{templateName}"</strong> will be permanently deleted. This action cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="sm:flex-row gap-2 mt-2">
          <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)} disabled={isLoading}>
            Cancel
          </Button>
          <Button variant="destructive" className="flex-1 gap-2" onClick={onConfirm} disabled={isLoading}>
            {isLoading ? (
              <span className="animate-spin h-4 w-4 border-2 border-white/30 border-t-white rounded-full" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
            Delete Template
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
```

- [ ] **Step 3: Create `components/templates/EmptyState.tsx`**

```typescript
'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import { slideUp } from '@/lib/animations'
import { LucideIcon } from 'lucide-react'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
  createHref: string
  createLabel: string
}

export function EmptyState({ icon: Icon, title, description, createHref, createLabel }: EmptyStateProps) {
  return (
    <motion.div
      variants={slideUp}
      initial="initial"
      animate="enter"
      className="flex flex-col items-center justify-center py-20 text-center"
    >
      <div className="h-12 w-12 rounded-xl bg-muted flex items-center justify-center mb-4">
        <Icon className="h-5 w-5 text-muted-foreground" />
      </div>
      <h3 className="text-base font-semibold text-foreground mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-xs mb-6">{description}</p>
      <Button asChild className="bg-violet-600 hover:bg-violet-700 text-white gap-2">
        <Link href={createHref}>
          <Plus className="h-4 w-4" />
          {createLabel}
        </Link>
      </Button>
    </motion.div>
  )
}
```

- [ ] **Step 4: Create `components/ui/LoadingState.tsx`**

```typescript
import { Skeleton } from '@/components/ui/skeleton'

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-0">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 py-3 px-4 border-b border-border last:border-0">
          <Skeleton className="h-4 flex-1 max-w-[200px]" />
          <Skeleton className="h-5 w-16 rounded-md" />
          <Skeleton className="h-5 w-14 rounded-md" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-7 w-7 rounded" />
        </div>
      ))}
    </div>
  )
}

export function MetricCardSkeleton() {
  return (
    <div className="bg-card border border-border rounded-xl p-5 space-y-3">
      <Skeleton className="h-3.5 w-24" />
      <Skeleton className="h-8 w-16" />
      <Skeleton className="h-3 w-20" />
    </div>
  )
}

export function EditorSkeleton() {
  return (
    <div className="flex gap-0 h-full">
      <div className="flex-1 p-4 space-y-2 border-r border-border">
        {Array.from({ length: 20 }).map((_, i) => (
          <Skeleton key={i} className="h-4" style={{ width: `${60 + Math.random() * 40}%` }} />
        ))}
      </div>
      <div className="flex-1 bg-muted/30" />
    </div>
  )
}
```

- [ ] **Step 5: Create `components/templates/TemplateTable.tsx`**

```typescript
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { MoreHorizontal, Pencil, Copy, Trash2, Archive, Eye } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { StatusBadge } from './StatusBadge'
import { ChannelBadge } from './ChannelBadge'
import { DeleteConfirmModal } from './DeleteConfirmModal'
import { AnyTemplate, TemplateChannel } from '@/lib/store/types'
import { formatRelativeDate } from '@/lib/utils'
import { staggerContainer, staggerItem } from '@/lib/animations'
import { cn } from '@/lib/utils'

interface TemplateTableProps {
  templates: AnyTemplate[]
  channel: TemplateChannel
  onDelete: (id: string) => void
  onDuplicate: (template: AnyTemplate) => void
  onArchive: (id: string) => void
  editBasePath: string
}

export function TemplateTable({ templates, channel, onDelete, onDuplicate, onArchive, editBasePath }: TemplateTableProps) {
  const [deleteTarget, setDeleteTarget] = useState<AnyTemplate | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    await new Promise(r => setTimeout(r, 600))
    onDelete(deleteTarget.id)
    setIsDeleting(false)
    setDeleteTarget(null)
  }

  if (templates.length === 0) return null

  return (
    <>
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">Name</th>
                {channel === 'email' && <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">Subject</th>}
                {channel === 'whatsapp' && <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">Category</th>}
                {channel === 'sms' && <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">Chars / Segments</th>}
                <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">Status</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">Updated</th>
                <th className="py-3 px-4 w-12"></th>
              </tr>
            </thead>
            <motion.tbody variants={staggerContainer} initial="initial" animate="enter">
              {templates.map((template) => (
                <motion.tr
                  key={template.id}
                  variants={staggerItem}
                  className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors group"
                >
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2.5">
                      <ChannelBadge channel={template.channel} />
                      <span className="font-medium text-foreground">{template.name}</span>
                    </div>
                  </td>
                  {channel === 'email' && (
                    <td className="py-3.5 px-4 text-muted-foreground max-w-[200px] truncate">
                      {'subject' in template ? template.subject : '—'}
                    </td>
                  )}
                  {channel === 'whatsapp' && (
                    <td className="py-3.5 px-4">
                      {'category' in template && (
                        <span className="text-xs font-medium text-muted-foreground capitalize">{template.category}</span>
                      )}
                    </td>
                  )}
                  {channel === 'sms' && (
                    <td className="py-3.5 px-4 text-muted-foreground text-xs font-mono">
                      {'characterCount' in template ? `${template.characterCount} / ${template.segments}` : '—'}
                    </td>
                  )}
                  <td className="py-3.5 px-4"><StatusBadge status={template.status} /></td>
                  <td className="py-3.5 px-4 text-muted-foreground text-sm">{formatRelativeDate(template.updatedAt)}</td>
                  <td className="py-3.5 px-4">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity" aria-label="Actions">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-40">
                        <DropdownMenuItem asChild>
                          <Link href={`${editBasePath}/${template.id}`} className="gap-2">
                            <Pencil className="h-3.5 w-3.5" /> Edit
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onDuplicate(template)} className="gap-2">
                          <Copy className="h-3.5 w-3.5" /> Duplicate
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => onArchive(template.id)} className="gap-2">
                          <Archive className="h-3.5 w-3.5" /> Archive
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => setDeleteTarget(template)}
                          className="gap-2 text-destructive focus:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </motion.tr>
              ))}
            </motion.tbody>
          </table>
        </div>
      </div>

      <DeleteConfirmModal
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        templateName={deleteTarget?.name ?? ''}
        onConfirm={handleDelete}
        isLoading={isDeleting}
      />
    </>
  )
}
```

---

## Task 11: Email Templates List Page

**Files:**
- Create: `app/(dashboard)/email-templates/page.tsx`

- [ ] **Step 1: Create `app/(dashboard)/email-templates/page.tsx`**

```typescript
'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Plus, Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { TemplateToolbar } from '@/components/templates/TemplateToolbar'
import { TemplateTable } from '@/components/templates/TemplateTable'
import { EmptyState } from '@/components/templates/EmptyState'
import { useTemplates } from '@/lib/store/TemplateContext'
import { EmailTemplate, TemplateStatus } from '@/lib/store/types'
import { generateId } from '@/lib/utils'
import { toast } from 'sonner'

export default function EmailTemplatesPage() {
  const { state, dispatch } = useTemplates()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<TemplateStatus | 'all'>('all')
  const [sortBy, setSortBy] = useState<'updatedAt' | 'name'>('updatedAt')
  const [view, setView] = useState<'table' | 'grid'>('table')

  const filtered = useMemo(() => {
    let list = [...state.emailTemplates]
    if (search) list = list.filter(t => t.name.toLowerCase().includes(search.toLowerCase()) || t.subject.toLowerCase().includes(search.toLowerCase()))
    if (statusFilter !== 'all') list = list.filter(t => t.status === statusFilter)
    list.sort((a, b) => sortBy === 'name' ? a.name.localeCompare(b.name) : new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    return list
  }, [state.emailTemplates, search, statusFilter, sortBy])

  const handleDelete = (id: string) => {
    dispatch({ type: 'DELETE_EMAIL', payload: id })
    toast.success('Template deleted')
  }

  const handleDuplicate = (template: EmailTemplate) => {
    const copy: EmailTemplate = {
      ...template,
      id: generateId('email'),
      name: `${template.name} (Copy)`,
      status: 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    dispatch({ type: 'ADD_EMAIL', payload: copy })
    toast.success('Template duplicated')
  }

  const handleArchive = (id: string) => {
    const tpl = state.emailTemplates.find(t => t.id === id)
    if (!tpl) return
    dispatch({ type: 'UPDATE_EMAIL', payload: { ...tpl, status: 'archived', updatedAt: new Date().toISOString() } })
    toast.success('Template archived')
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Email Templates</h1>
          <p className="text-muted-foreground text-sm mt-1">Create and manage reusable HTML email templates.</p>
        </div>
        <Button asChild className="bg-violet-600 hover:bg-violet-700 text-white gap-2 h-9">
          <Link href="/email-templates/new">
            <Plus className="h-4 w-4" /> Create Template
          </Link>
        </Button>
      </div>

      <TemplateToolbar
        search={search} onSearchChange={setSearch}
        statusFilter={statusFilter} onStatusFilterChange={setStatusFilter}
        sortBy={sortBy} onSortByChange={setSortBy}
        view={view} onViewChange={setView}
        count={filtered.length}
      />

      {filtered.length === 0 && !search && statusFilter === 'all' ? (
        <EmptyState
          icon={Mail}
          title="No email templates yet"
          description="Create your first HTML email template to get started with your communication workflows."
          createHref="/email-templates/new"
          createLabel="Create Email Template"
        />
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground text-sm">No templates match your filters.</div>
      ) : (
        <TemplateTable
          templates={filtered}
          channel="email"
          onDelete={handleDelete}
          onDuplicate={(t) => handleDuplicate(t as EmailTemplate)}
          onArchive={handleArchive}
          editBasePath="/email-templates"
        />
      )}
    </div>
  )
}
```

---

## Task 12: Email Template Editor

**Files:**
- Create: `app/(dashboard)/email-templates/new/page.tsx`
- Create: `app/(dashboard)/email-templates/[id]/page.tsx`
- Create: `components/email-editor/EmailEditorPage.tsx`
- Create: `components/email-editor/MonacoEditorWrapper.tsx`
- Create: `components/email-editor/EmailPreview.tsx`
- Create: `components/email-editor/VariablePanel.tsx`

- [ ] **Step 1: Create `components/email-editor/MonacoEditorWrapper.tsx`**

This file uses dynamic import — Monaco is never bundled for other pages.

```typescript
'use client'

import { useRef, useCallback } from 'react'
import dynamic from 'next/dynamic'
import type { editor } from 'monaco-editor'
import { Button } from '@/components/ui/button'
import { Copy, RotateCcw, Code2 } from 'lucide-react'
import { toast } from 'sonner'
import { EditorSkeleton } from '@/components/ui/LoadingState'

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), {
  ssr: false,
  loading: () => <EditorSkeleton />,
})

const DEFAULT_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Email Template</title>
</head>
<body style="margin:0;padding:0;font-family:Inter,sans-serif;background:#f9f9f9;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 0;">
    <tr><td>
      <table width="600" align="center" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:8px;padding:40px;">
        <tr><td>
          <h1 style="color:#18181b;font-size:28px;font-weight:700;margin:0 0 16px;">Hello {{name}}</h1>
          <p style="color:#52525b;font-size:16px;line-height:1.7;margin:0 0 24px;">Welcome to <strong>{{company}}</strong>.</p>
          <a href="{{cta_link}}" style="display:inline-block;background:#8b5cf6;color:#fff;padding:14px 28px;border-radius:6px;text-decoration:none;font-weight:600;">Get Started</a>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`

interface MonacoEditorWrapperProps {
  value: string
  onChange: (value: string) => void
  theme?: 'vs-dark' | 'light'
  onInsertAtCursor?: (text: string) => void
  editorRef?: React.MutableRefObject<editor.IStandaloneCodeEditor | null>
}

export function MonacoEditorWrapper({ value, onChange, theme = 'light', editorRef, onInsertAtCursor }: MonacoEditorWrapperProps) {
  const internalRef = useRef<editor.IStandaloneCodeEditor | null>(null)
  const ref = editorRef ?? internalRef

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(value)
    toast.success('HTML copied to clipboard')
  }, [value])

  const handleReset = useCallback(() => {
    onChange(DEFAULT_HTML)
    toast.info('Editor reset to default template')
  }, [onChange])

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center gap-1.5 px-3 py-2 border-b border-border bg-muted/30 flex-shrink-0">
        <Code2 className="h-3.5 w-3.5 text-muted-foreground mr-1" />
        <span className="text-xs text-muted-foreground font-medium">HTML Editor</span>
        <div className="ml-auto flex items-center gap-1">
          <Button variant="ghost" size="sm" className="h-6 text-xs gap-1.5" onClick={handleCopy}>
            <Copy className="h-3 w-3" /> Copy
          </Button>
          <Button variant="ghost" size="sm" className="h-6 text-xs gap-1.5" onClick={handleReset}>
            <RotateCcw className="h-3 w-3" /> Reset
          </Button>
        </div>
      </div>

      {/* Monaco */}
      <div className="flex-1 min-h-0">
        <MonacoEditor
          height="100%"
          language="html"
          value={value}
          theme={theme === 'vs-dark' ? 'vs-dark' : 'vs'}
          onChange={(v) => onChange(v ?? '')}
          onMount={(editor) => { ref.current = editor }}
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            fontFamily: 'JetBrains Mono, monospace',
            lineHeight: 20,
            wordWrap: 'on',
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            renderLineHighlight: 'gutter',
            scrollbar: { verticalScrollbarSize: 4, horizontalScrollbarSize: 4 },
            padding: { top: 12, bottom: 12 },
          }}
        />
      </div>
    </div>
  )
}

export { DEFAULT_HTML }
```

- [ ] **Step 2: Create `components/email-editor/EmailPreview.tsx`**

```typescript
'use client'

import { useState, useEffect, useRef } from 'react'
import DOMPurify from 'dompurify'
import { Monitor, Tablet, Smartphone } from 'lucide-react'
import { cn } from '@/lib/utils'

type DeviceWidth = 'desktop' | 'tablet' | 'mobile'

const DEVICE_WIDTHS: Record<DeviceWidth, string> = {
  desktop: '100%',
  tablet: '768px',
  mobile: '375px',
}

interface EmailPreviewProps {
  html: string
  subject?: string
  fromName?: string
  fromEmail?: string
}

export function EmailPreview({ html, subject = 'Email Preview', fromName = 'Sender', fromEmail = 'noreply@example.com' }: EmailPreviewProps) {
  const [device, setDevice] = useState<DeviceWidth>('desktop')
  const iframeRef = useRef<HTMLIFrameElement>(null)

  useEffect(() => {
    const iframe = iframeRef.current
    if (!iframe) return
    const clean = typeof window !== 'undefined' ? DOMPurify.sanitize(html, { FORCE_BODY: false, ADD_TAGS: ['style', 'head', 'html', 'body'] }) : html
    const doc = iframe.contentDocument
    if (!doc) return
    doc.open()
    doc.write(clean)
    doc.close()
  }, [html])

  const devices = [
    { key: 'desktop' as DeviceWidth, icon: Monitor, label: 'Desktop' },
    { key: 'tablet' as DeviceWidth, icon: Tablet, label: 'Tablet' },
    { key: 'mobile' as DeviceWidth, icon: Smartphone, label: 'Mobile' },
  ]

  return (
    <div className="flex flex-col h-full">
      {/* Preview header */}
      <div className="flex-shrink-0 border-b border-border bg-muted/30 px-4 py-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Preview</span>
          <div className="flex items-center gap-0.5 border border-border rounded-md overflow-hidden">
            {devices.map((d) => (
              <button
                key={d.key}
                onClick={() => setDevice(d.key)}
                aria-label={d.label}
                className={cn('h-6 w-8 flex items-center justify-center transition-colors', device === d.key ? 'bg-background text-foreground' : 'text-muted-foreground hover:text-foreground')}
              >
                <d.icon className="h-3 w-3" />
              </button>
            ))}
          </div>
        </div>
        {/* Email meta */}
        <div className="bg-background rounded-md border border-border p-3 space-y-1.5 text-xs">
          <div className="flex gap-2"><span className="text-muted-foreground w-10 flex-shrink-0">From:</span><span className="text-foreground">{fromName} &lt;{fromEmail}&gt;</span></div>
          <div className="flex gap-2"><span className="text-muted-foreground w-10 flex-shrink-0">To:</span><span className="text-muted-foreground">user@example.com</span></div>
          <div className="flex gap-2"><span className="text-muted-foreground w-10 flex-shrink-0">Subject:</span><span className="font-medium text-foreground">{subject || '(no subject)'}</span></div>
        </div>
      </div>

      {/* Iframe container */}
      <div className="flex-1 overflow-auto bg-muted/20 p-4 flex justify-center">
        <div
          className="transition-all duration-300 bg-white shadow-sm rounded-lg overflow-hidden"
          style={{ width: DEVICE_WIDTHS[device], maxWidth: '100%', minHeight: '400px' }}
        >
          <iframe
            ref={iframeRef}
            title="Email preview"
            className="w-full h-full min-h-[400px] border-0"
            sandbox="allow-same-origin"
          />
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Create `components/email-editor/VariablePanel.tsx`**

```typescript
'use client'

import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

const DEFAULT_VARIABLES = ['name', 'email', 'company', 'invoice_number', 'reset_link', 'cta_link', 'otp_code', 'amount', 'due_date', 'month']

interface VariablePanelProps {
  variables?: string[]
  onInsert: (variable: string) => void
}

export function VariablePanel({ variables = DEFAULT_VARIABLES, onInsert }: VariablePanelProps) {
  const [copied, setCopied] = useState<string | null>(null)

  const handleCopy = (variable: string) => {
    navigator.clipboard.writeText(`{{${variable}}}`)
    setCopied(variable)
    toast.success(`{{${variable}}} copied`)
    setTimeout(() => setCopied(null), 1500)
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="px-3 py-2.5 border-b border-border">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Available Variables</p>
      </div>
      <div className="p-2 space-y-0.5">
        {variables.map((variable) => (
          <div
            key={variable}
            className="flex items-center justify-between px-2.5 py-1.5 rounded-md hover:bg-muted group cursor-pointer transition-colors"
            onClick={() => onInsert(`{{${variable}}}`)}
          >
            <code className="text-xs font-mono text-violet-600 dark:text-violet-400">{`{{${variable}}}`}</code>
            <button
              onClick={(e) => { e.stopPropagation(); handleCopy(variable) }}
              className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-foreground"
              aria-label={`Copy {{${variable}}}`}
            >
              {copied === variable ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Create `components/email-editor/EmailEditorPage.tsx`**

```typescript
'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import type { editor } from 'monaco-editor'
import { ArrowLeft, Save, Eye, SendHorizontal, Columns2, Smartphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { MonacoEditorWrapper, DEFAULT_HTML } from './MonacoEditorWrapper'
import { EmailPreview } from './EmailPreview'
import { VariablePanel } from './VariablePanel'
import { useTemplates } from '@/lib/store/TemplateContext'
import { EmailTemplate } from '@/lib/store/types'
import { generateId } from '@/lib/utils'
import { toast } from 'sonner'
import { useTheme } from 'next-themes'
import Link from 'next/link'
import { extractVariables } from '@/lib/utils'

const emailSchema = z.object({
  name: z.string().min(1, 'Template name is required'),
  subject: z.string().min(1, 'Subject is required'),
  fromName: z.string().optional(),
  fromEmail: z.string().email('Enter a valid email').optional().or(z.literal('')),
  previewText: z.string().optional(),
})
type EmailFormData = z.infer<typeof emailSchema>

interface EmailEditorPageProps {
  templateId?: string
}

export function EmailEditorPage({ templateId }: EmailEditorPageProps) {
  const router = useRouter()
  const { state, dispatch } = useTemplates()
  const { theme } = useTheme()
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null)

  const existing = templateId ? state.emailTemplates.find(t => t.id === templateId) : undefined
  const [html, setHtml] = useState(existing?.htmlContent ?? DEFAULT_HTML)
  const [isSaving, setIsSaving] = useState(false)
  const [activeTab, setActiveTab] = useState<'editor' | 'preview'>('editor')

  const { register, handleSubmit, watch, formState: { errors } } = useForm<EmailFormData>({
    resolver: zodResolver(emailSchema),
    defaultValues: {
      name: existing?.name ?? '',
      subject: existing?.subject ?? '',
      fromName: existing?.fromName ?? 'Team TemplateHub',
      fromEmail: existing?.fromEmail ?? 'noreply@example.com',
      previewText: existing?.previewText ?? '',
    },
  })

  const watchedFields = watch()
  const variables = extractVariables(html)

  const handleInsertVariable = useCallback((variable: string) => {
    const editor = editorRef.current
    if (!editor) {
      navigator.clipboard.writeText(variable)
      toast.info(`${variable} copied — paste it in the editor`)
      return
    }
    const selection = editor.getSelection()
    if (!selection) return
    editor.executeEdits('insert-variable', [{ range: selection, text: variable }])
    editor.focus()
  }, [])

  const saveTemplate = async (status: 'draft' | 'active') => {
    return new Promise<void>((resolve, reject) => {
      handleSubmit((data) => {
        setIsSaving(true)
        setTimeout(() => {
          const now = new Date().toISOString()
          const template: EmailTemplate = {
            id: existing?.id ?? generateId('email'),
            channel: 'email',
            status,
            createdAt: existing?.createdAt ?? now,
            updatedAt: now,
            htmlContent: html,
            ...data,
          }
          if (existing) {
            dispatch({ type: 'UPDATE_EMAIL', payload: template })
          } else {
            dispatch({ type: 'ADD_EMAIL', payload: template })
          }
          setIsSaving(false)
          toast.success(status === 'active' ? 'Template published!' : 'Draft saved')
          router.push('/email-templates')
          resolve()
        }, 800)
      }, reject)()
    })
  }

  return (
    <div className="flex flex-col h-[calc(100vh-56px)]">
      {/* Header */}
      <div className="flex-shrink-0 flex items-center justify-between px-6 py-3 border-b border-border bg-background">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
            <Link href="/email-templates"><ArrowLeft className="h-4 w-4" /></Link>
          </Button>
          <div>
            <h1 className="text-sm font-semibold">{existing ? 'Edit Email Template' : 'Create Email Template'}</h1>
            <p className="text-xs text-muted-foreground">HTML editor with live preview</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs" onClick={() => saveTemplate('draft')} disabled={isSaving}>
            <Save className="h-3.5 w-3.5" /> Save Draft
          </Button>
          <Button size="sm" className="h-8 gap-1.5 text-xs bg-violet-600 hover:bg-violet-700 text-white" onClick={() => saveTemplate('active')} disabled={isSaving}>
            {isSaving ? <span className="animate-spin h-3.5 w-3.5 border-2 border-white/30 border-t-white rounded-full" /> : <SendHorizontal className="h-3.5 w-3.5" />}
            Publish
          </Button>
        </div>
      </div>

      {/* Desktop: 3-column layout */}
      <div className="flex-1 min-h-0 hidden lg:grid grid-cols-[280px_1fr_1fr]">
        {/* Config panel */}
        <div className="border-r border-border overflow-y-auto">
          <div className="p-4 space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Template Name *</Label>
              <Input className="h-8 text-sm" placeholder="e.g. Welcome Email" {...register('name')} />
              {errors.name && <p className="text-destructive text-xs">{errors.name.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Subject Line *</Label>
              <Input className="h-8 text-sm" placeholder="e.g. Welcome to {{company}}!" {...register('subject')} />
              {errors.subject && <p className="text-destructive text-xs">{errors.subject.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">From Name</Label>
              <Input className="h-8 text-sm" placeholder="Team TemplateHub" {...register('fromName')} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">From Email</Label>
              <Input className="h-8 text-sm" placeholder="noreply@example.com" {...register('fromEmail')} />
              {errors.fromEmail && <p className="text-destructive text-xs">{errors.fromEmail.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Preview Text</Label>
              <Input className="h-8 text-sm" placeholder="Short preview shown in inbox..." {...register('previewText')} />
            </div>
          </div>
          <div className="border-t border-border">
            <VariablePanel variables={variables.length > 0 ? variables : undefined} onInsert={handleInsertVariable} />
          </div>
        </div>

        {/* Monaco editor */}
        <div className="border-r border-border min-h-0">
          <MonacoEditorWrapper
            value={html}
            onChange={setHtml}
            theme={theme === 'dark' ? 'vs-dark' : 'light'}
            editorRef={editorRef}
            onInsertAtCursor={handleInsertVariable}
          />
        </div>

        {/* Live preview */}
        <div className="min-h-0">
          <EmailPreview
            html={html}
            subject={watchedFields.subject}
            fromName={watchedFields.fromName}
            fromEmail={watchedFields.fromEmail}
          />
        </div>
      </div>

      {/* Mobile: tabs */}
      <div className="flex-1 min-h-0 lg:hidden flex flex-col">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'editor' | 'preview')} className="flex flex-col h-full">
          <TabsList className="mx-4 mt-3 w-auto self-start">
            <TabsTrigger value="editor" className="gap-1.5 text-xs"><Columns2 className="h-3.5 w-3.5" />Editor</TabsTrigger>
            <TabsTrigger value="preview" className="gap-1.5 text-xs"><Eye className="h-3.5 w-3.5" />Preview</TabsTrigger>
          </TabsList>
          <TabsContent value="editor" className="flex-1 min-h-0 mt-0 overflow-y-auto">
            <div className="p-4 space-y-3 border-b border-border">
              <Input placeholder="Template name *" {...register('name')} />
              <Input placeholder="Subject line *" {...register('subject')} />
            </div>
            <div className="h-[60vh]">
              <MonacoEditorWrapper value={html} onChange={setHtml} theme={theme === 'dark' ? 'vs-dark' : 'light'} editorRef={editorRef} />
            </div>
          </TabsContent>
          <TabsContent value="preview" className="flex-1 min-h-0 mt-0">
            <EmailPreview html={html} subject={watchedFields.subject} fromName={watchedFields.fromName} fromEmail={watchedFields.fromEmail} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
```

- [ ] **Step 5: Create editor page routes**

`app/(dashboard)/email-templates/new/page.tsx`:
```typescript
import { EmailEditorPage } from '@/components/email-editor/EmailEditorPage'
export default function NewEmailTemplatePage() {
  return <EmailEditorPage />
}
```

`app/(dashboard)/email-templates/[id]/page.tsx`:
```typescript
import { EmailEditorPage } from '@/components/email-editor/EmailEditorPage'
export default function EditEmailTemplatePage({ params }: { params: { id: string } }) {
  return <EmailEditorPage templateId={params.id} />
}
```

- [ ] **Step 6: Visual verify** — create a new email template, edit HTML, see live preview update, save as draft or publish, see success toast

---

## Task 13: WhatsApp Templates List Page

**Files:**
- Create: `app/(dashboard)/whatsapp-templates/page.tsx`

- [ ] **Step 1: Create `app/(dashboard)/whatsapp-templates/page.tsx`**

```typescript
'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Plus, MessageCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { TemplateToolbar } from '@/components/templates/TemplateToolbar'
import { TemplateTable } from '@/components/templates/TemplateTable'
import { EmptyState } from '@/components/templates/EmptyState'
import { useTemplates } from '@/lib/store/TemplateContext'
import { WhatsAppTemplate, TemplateStatus } from '@/lib/store/types'
import { generateId } from '@/lib/utils'
import { toast } from 'sonner'

export default function WhatsAppTemplatesPage() {
  const { state, dispatch } = useTemplates()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<TemplateStatus | 'all'>('all')
  const [sortBy, setSortBy] = useState<'updatedAt' | 'name'>('updatedAt')
  const [view, setView] = useState<'table' | 'grid'>('table')

  const filtered = useMemo(() => {
    let list = [...state.whatsappTemplates]
    if (search) list = list.filter(t => t.name.toLowerCase().includes(search.toLowerCase()) || t.message.toLowerCase().includes(search.toLowerCase()))
    if (statusFilter !== 'all') list = list.filter(t => t.status === statusFilter)
    list.sort((a, b) => sortBy === 'name' ? a.name.localeCompare(b.name) : new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    return list
  }, [state.whatsappTemplates, search, statusFilter, sortBy])

  const handleDelete = (id: string) => { dispatch({ type: 'DELETE_WHATSAPP', payload: id }); toast.success('Template deleted') }
  const handleDuplicate = (template: WhatsAppTemplate) => {
    dispatch({ type: 'ADD_WHATSAPP', payload: { ...template, id: generateId('wa'), name: `${template.name} (Copy)`, status: 'draft', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } })
    toast.success('Template duplicated')
  }
  const handleArchive = (id: string) => {
    const tpl = state.whatsappTemplates.find(t => t.id === id)
    if (!tpl) return
    dispatch({ type: 'UPDATE_WHATSAPP', payload: { ...tpl, status: 'archived', updatedAt: new Date().toISOString() } })
    toast.success('Template archived')
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">WhatsApp Templates</h1>
          <p className="text-muted-foreground text-sm mt-1">Create reusable WhatsApp communication templates.</p>
        </div>
        <Button asChild className="bg-violet-600 hover:bg-violet-700 text-white gap-2 h-9">
          <Link href="/whatsapp-templates/new"><Plus className="h-4 w-4" /> Create Template</Link>
        </Button>
      </div>

      <TemplateToolbar search={search} onSearchChange={setSearch} statusFilter={statusFilter} onStatusFilterChange={setStatusFilter} sortBy={sortBy} onSortByChange={setSortBy} view={view} onViewChange={setView} count={filtered.length} />

      {filtered.length === 0 && !search && statusFilter === 'all' ? (
        <EmptyState icon={MessageCircle} title="No WhatsApp templates yet" description="Create reusable WhatsApp message templates for your customer communications." createHref="/whatsapp-templates/new" createLabel="Create WhatsApp Template" />
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground text-sm">No templates match your filters.</div>
      ) : (
        <TemplateTable templates={filtered} channel="whatsapp" onDelete={handleDelete} onDuplicate={(t) => handleDuplicate(t as WhatsAppTemplate)} onArchive={handleArchive} editBasePath="/whatsapp-templates" />
      )}
    </div>
  )
}
```

---

## Task 14: WhatsApp Template Editor

**Files:**
- Create: `app/(dashboard)/whatsapp-templates/new/page.tsx`
- Create: `app/(dashboard)/whatsapp-templates/[id]/page.tsx`
- Create: `components/whatsapp-editor/WhatsAppEditorPage.tsx`
- Create: `components/whatsapp-editor/WhatsAppPreview.tsx`

- [ ] **Step 1: Create `components/whatsapp-editor/WhatsAppPreview.tsx`**

```typescript
'use client'

import { Check } from 'lucide-react'
import { replaceVariables } from '@/lib/sms-utils'

interface WhatsAppPreviewProps {
  message: string
  contactName?: string
  timestamp?: string
}

function formatMessage(message: string) {
  return message
    .replace(/\*([^*]+)\*/g, '<strong>$1</strong>')
    .replace(/_([^_]+)_/g, '<em>$1</em>')
    .replace(/\n/g, '<br />')
}

export function WhatsAppPreview({ message, contactName = 'Business', timestamp }: WhatsAppPreviewProps) {
  const now = new Date()
  const time = timestamp ?? now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })

  const previewMessage = replaceVariables(message, {
    name: 'John', order_id: '#ORD-1234', amount: '$99.00',
    delivery_date: 'Mar 15', company: 'TemplateHub',
    otp: '123456', minutes: '5', items: '2 items',
  })

  return (
    <div className="flex items-center justify-center h-full p-6">
      {/* Phone frame */}
      <div className="relative w-[300px]">
        {/* Phone border */}
        <div className="bg-[#1a1a2e] rounded-[40px] p-2.5 shadow-2xl">
          {/* Screen */}
          <div className="rounded-[32px] overflow-hidden bg-[#e5ddd5] dark:bg-[#2a2a2a]" style={{ height: '580px' }}>
            {/* Status bar */}
            <div className="flex items-center justify-between px-5 py-2 bg-[#075e54] text-white text-[10px]">
              <span>9:41</span>
              <div className="flex gap-1">
                <span>▮▮▮▮</span>
                <span>WiFi</span>
              </div>
            </div>

            {/* Chat header */}
            <div className="flex items-center gap-2.5 px-3 py-2 bg-[#075e54]">
              <div className="h-8 w-8 rounded-full bg-[#128c7e] flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                {contactName.charAt(0)}
              </div>
              <div>
                <p className="text-white text-xs font-semibold leading-none">{contactName}</p>
                <p className="text-[#b2dfdb] text-[10px] mt-0.5">online</p>
              </div>
            </div>

            {/* Chat background pattern */}
            <div className="relative flex-1 overflow-y-auto px-3 py-3" style={{ height: '440px', background: '#e5ddd5 url("data:image/svg+xml,%3Csvg width=\'20\' height=\'20\' viewBox=\'0 0 20 20\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'%23c4c4c4\' fill-opacity=\'0.15\'%3E%3Cpath d=\'M10 0L0 10L10 20L20 10z\'/%3E%3C/g%3E%3C/svg%3E")' }}>
              {/* Message bubble */}
              <div className="flex justify-end">
                <div className="relative max-w-[220px]">
                  <div className="bg-[#dcf8c6] rounded-lg rounded-tr-none px-3 py-2 shadow-sm">
                    <p
                      className="text-[#1a1a1a] text-xs leading-relaxed break-words"
                      dangerouslySetInnerHTML={{ __html: formatMessage(previewMessage) || 'Your message will appear here...' }}
                    />
                    <div className="flex items-center justify-end gap-1 mt-1">
                      <span className="text-[#7c9e87] text-[9px]">{time}</span>
                      <Check className="h-2.5 w-2.5 text-[#4fc3f7]" />
                      <Check className="h-2.5 w-2.5 text-[#4fc3f7] -ml-1.5" />
                    </div>
                  </div>
                  {/* Tail */}
                  <div className="absolute top-0 right-[-6px] w-0 h-0" style={{ borderLeft: '6px solid #dcf8c6', borderBottom: '6px solid transparent' }} />
                </div>
              </div>
            </div>

            {/* Input bar */}
            <div className="flex items-center gap-2 px-2 py-1.5 bg-[#f0f0f0] border-t border-[#d8d8d8]">
              <div className="flex-1 bg-white rounded-full px-3 py-1.5">
                <p className="text-[10px] text-[#999]">Type a message</p>
              </div>
              <div className="h-7 w-7 rounded-full bg-[#075e54] flex items-center justify-center flex-shrink-0">
                <span className="text-white text-xs">➤</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Create `components/whatsapp-editor/WhatsAppEditorPage.tsx`**

```typescript
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, Save, SendHorizontal, Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { WhatsAppPreview } from './WhatsAppPreview'
import { useTemplates } from '@/lib/store/TemplateContext'
import { WhatsAppTemplate } from '@/lib/store/types'
import { generateId, extractVariables } from '@/lib/utils'
import { toast } from 'sonner'
import Link from 'next/link'

const waSchema = z.object({
  name: z.string().min(1, 'Required'),
  category: z.enum(['marketing', 'utility', 'authentication']),
  message: z.string().min(1, 'Message is required').max(1024, 'Max 1024 characters'),
})
type WAFormData = z.infer<typeof waSchema>

interface WhatsAppEditorPageProps {
  templateId?: string
}

const VARIABLES = ['name', 'order_id', 'amount', 'date', 'company', 'otp', 'minutes', 'link', 'invoice_number', 'delivery_date']

export function WhatsAppEditorPage({ templateId }: WhatsAppEditorPageProps) {
  const router = useRouter()
  const { state, dispatch } = useTemplates()
  const existing = templateId ? state.whatsappTemplates.find(t => t.id === templateId) : undefined
  const [isSaving, setIsSaving] = useState(false)
  const [activeTab, setActiveTab] = useState<'editor' | 'preview'>('editor')

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<WAFormData>({
    resolver: zodResolver(waSchema),
    defaultValues: {
      name: existing?.name ?? '',
      category: existing?.category ?? 'utility',
      message: existing?.message ?? 'Hello {{name}},\n\nYour order {{order_id}} has been confirmed.\n\nThank you!',
    },
  })

  const message = watch('message')
  const charCount = message.length
  const variables = extractVariables(message)

  const insertVariable = (variable: string) => {
    const textarea = document.getElementById('wa-message') as HTMLTextAreaElement
    if (!textarea) return
    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const newValue = message.slice(0, start) + `{{${variable}}}` + message.slice(end)
    setValue('message', newValue)
    setTimeout(() => { textarea.selectionStart = textarea.selectionEnd = start + variable.length + 4; textarea.focus() }, 0)
  }

  const save = async (status: 'draft' | 'active') => {
    handleSubmit((data) => {
      setIsSaving(true)
      setTimeout(() => {
        const now = new Date().toISOString()
        const template: WhatsAppTemplate = {
          id: existing?.id ?? generateId('wa'),
          channel: 'whatsapp',
          status,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
          variables,
          ...data,
        }
        if (existing) dispatch({ type: 'UPDATE_WHATSAPP', payload: template })
        else dispatch({ type: 'ADD_WHATSAPP', payload: template })
        setIsSaving(false)
        toast.success(status === 'active' ? 'Template published!' : 'Draft saved')
        router.push('/whatsapp-templates')
      }, 800)
    })()
  }

  const EditorPanel = (
    <div className="space-y-4 p-4 overflow-y-auto h-full">
      <div className="space-y-1.5">
        <Label className="text-xs font-medium">Template Name *</Label>
        <Input className="h-8 text-sm" placeholder="e.g. Order Confirmation" {...register('name')} />
        {errors.name && <p className="text-destructive text-xs">{errors.name.message}</p>}
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs font-medium">Category</Label>
        <Select defaultValue={existing?.category ?? 'utility'} onValueChange={(v) => setValue('category', v as WAFormData['category'])}>
          <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="marketing">Marketing</SelectItem>
            <SelectItem value="utility">Utility</SelectItem>
            <SelectItem value="authentication">Authentication</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Variables */}
      <div className="space-y-2">
        <Label className="text-xs font-medium">Insert Variable</Label>
        <div className="flex flex-wrap gap-1.5">
          {VARIABLES.map((v) => (
            <button key={v} type="button" onClick={() => insertVariable(v)} className="inline-flex items-center px-2 py-0.5 rounded border border-violet-200 bg-violet-50 text-violet-700 text-xs font-mono hover:bg-violet-100 transition-colors dark:bg-violet-900/20 dark:text-violet-400 dark:border-violet-800">
              {`{{${v}}}`}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label className="text-xs font-medium">Message *</Label>
          <span className={`text-xs ${charCount > 900 ? 'text-amber-500' : 'text-muted-foreground'}`}>{charCount} / 1024</span>
        </div>
        <Textarea
          id="wa-message"
          className="min-h-[200px] text-sm font-mono resize-none"
          placeholder="Hello {{name}},..."
          {...register('message')}
        />
        {errors.message && <p className="text-destructive text-xs">{errors.message.message}</p>}
        <p className="text-xs text-muted-foreground">Use *bold*, _italic_, and &#123;&#123;variables&#125;&#125; in your message.</p>
      </div>

      {variables.length > 0 && (
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">Detected Variables</Label>
          <div className="flex flex-wrap gap-1.5">
            {variables.map((v) => (
              <span key={v} className="inline-flex items-center px-2 py-0.5 rounded-md bg-muted text-xs font-mono text-muted-foreground">
                {`{{${v}}}`}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )

  return (
    <div className="flex flex-col h-[calc(100vh-56px)]">
      {/* Header */}
      <div className="flex-shrink-0 flex items-center justify-between px-6 py-3 border-b border-border bg-background">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
            <Link href="/whatsapp-templates"><ArrowLeft className="h-4 w-4" /></Link>
          </Button>
          <div>
            <h1 className="text-sm font-semibold">{existing ? 'Edit WhatsApp Template' : 'Create WhatsApp Template'}</h1>
            <p className="text-xs text-muted-foreground">Template editor with live phone preview</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs" onClick={() => save('draft')} disabled={isSaving}><Save className="h-3.5 w-3.5" /> Save Draft</Button>
          <Button size="sm" className="h-8 gap-1.5 text-xs bg-violet-600 hover:bg-violet-700 text-white" onClick={() => save('active')} disabled={isSaving}>
            {isSaving ? <span className="animate-spin h-3.5 w-3.5 border-2 border-white/30 border-t-white rounded-full" /> : <SendHorizontal className="h-3.5 w-3.5" />}
            Publish
          </Button>
        </div>
      </div>

      {/* Desktop: 2-column */}
      <div className="flex-1 min-h-0 hidden lg:grid grid-cols-2">
        <div className="border-r border-border overflow-y-auto">{EditorPanel}</div>
        <div className="bg-muted/20"><WhatsAppPreview message={message} /></div>
      </div>

      {/* Mobile: tabs */}
      <div className="flex-1 min-h-0 lg:hidden flex flex-col">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'editor' | 'preview')} className="flex flex-col h-full">
          <TabsList className="mx-4 mt-3 w-auto self-start">
            <TabsTrigger value="editor" className="text-xs">Editor</TabsTrigger>
            <TabsTrigger value="preview" className="text-xs">Preview</TabsTrigger>
          </TabsList>
          <TabsContent value="editor" className="flex-1 min-h-0 mt-0 overflow-y-auto">{EditorPanel}</TabsContent>
          <TabsContent value="preview" className="flex-1 min-h-0 mt-0 bg-muted/20"><WhatsAppPreview message={message} /></TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Create route pages**

`app/(dashboard)/whatsapp-templates/new/page.tsx`:
```typescript
import { WhatsAppEditorPage } from '@/components/whatsapp-editor/WhatsAppEditorPage'
export default function NewWAPage() { return <WhatsAppEditorPage /> }
```

`app/(dashboard)/whatsapp-templates/[id]/page.tsx`:
```typescript
import { WhatsAppEditorPage } from '@/components/whatsapp-editor/WhatsAppEditorPage'
export default function EditWAPage({ params }: { params: { id: string } }) { return <WhatsAppEditorPage templateId={params.id} /> }
```

---

## Task 15: SMS Templates List Page

**Files:**
- Create: `app/(dashboard)/sms-templates/page.tsx`

- [ ] **Step 1: Create `app/(dashboard)/sms-templates/page.tsx`**

Pattern identical to WhatsApp list page — replace `whatsappTemplates` / `ADD_WHATSAPP` / `UPDATE_WHATSAPP` / `DELETE_WHATSAPP` with `smsTemplates` / `ADD_SMS` / `UPDATE_SMS` / `DELETE_SMS`. Change icon to `Smartphone`, title to "SMS Templates", subtitle to "Create concise SMS communication templates.", createHref to `/sms-templates/new`, editBasePath to `/sms-templates`, channel to `sms`.

Full implementation:

```typescript
'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Plus, Smartphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { TemplateToolbar } from '@/components/templates/TemplateToolbar'
import { TemplateTable } from '@/components/templates/TemplateTable'
import { EmptyState } from '@/components/templates/EmptyState'
import { useTemplates } from '@/lib/store/TemplateContext'
import { SMSTemplate, TemplateStatus } from '@/lib/store/types'
import { generateId } from '@/lib/utils'
import { calculateSMSSegments } from '@/lib/sms-utils'
import { toast } from 'sonner'

export default function SMSTemplatesPage() {
  const { state, dispatch } = useTemplates()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<TemplateStatus | 'all'>('all')
  const [sortBy, setSortBy] = useState<'updatedAt' | 'name'>('updatedAt')
  const [view, setView] = useState<'table' | 'grid'>('table')

  const filtered = useMemo(() => {
    let list = [...state.smsTemplates]
    if (search) list = list.filter(t => t.name.toLowerCase().includes(search.toLowerCase()) || t.message.toLowerCase().includes(search.toLowerCase()))
    if (statusFilter !== 'all') list = list.filter(t => t.status === statusFilter)
    list.sort((a, b) => sortBy === 'name' ? a.name.localeCompare(b.name) : new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    return list
  }, [state.smsTemplates, search, statusFilter, sortBy])

  const handleDelete = (id: string) => { dispatch({ type: 'DELETE_SMS', payload: id }); toast.success('Template deleted') }
  const handleDuplicate = (template: SMSTemplate) => {
    const { segments, characterCount } = calculateSMSSegments(template.message)
    dispatch({ type: 'ADD_SMS', payload: { ...template, id: generateId('sms'), name: `${template.name} (Copy)`, status: 'draft', segments, characterCount, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } })
    toast.success('Template duplicated')
  }
  const handleArchive = (id: string) => {
    const tpl = state.smsTemplates.find(t => t.id === id)
    if (!tpl) return
    dispatch({ type: 'UPDATE_SMS', payload: { ...tpl, status: 'archived', updatedAt: new Date().toISOString() } })
    toast.success('Template archived')
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">SMS Templates</h1>
          <p className="text-muted-foreground text-sm mt-1">Create concise SMS communication templates.</p>
        </div>
        <Button asChild className="bg-violet-600 hover:bg-violet-700 text-white gap-2 h-9">
          <Link href="/sms-templates/new"><Plus className="h-4 w-4" /> Create Template</Link>
        </Button>
      </div>
      <TemplateToolbar search={search} onSearchChange={setSearch} statusFilter={statusFilter} onStatusFilterChange={setStatusFilter} sortBy={sortBy} onSortByChange={setSortBy} view={view} onViewChange={setView} count={filtered.length} />
      {filtered.length === 0 && !search && statusFilter === 'all' ? (
        <EmptyState icon={Smartphone} title="No SMS templates yet" description="Create reusable SMS message templates with automatic character counting and segment calculation." createHref="/sms-templates/new" createLabel="Create SMS Template" />
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground text-sm">No templates match your filters.</div>
      ) : (
        <TemplateTable templates={filtered} channel="sms" onDelete={handleDelete} onDuplicate={(t) => handleDuplicate(t as SMSTemplate)} onArchive={handleArchive} editBasePath="/sms-templates" />
      )}
    </div>
  )
}
```

---

## Task 16: SMS Template Editor

**Files:**
- Create: `app/(dashboard)/sms-templates/new/page.tsx`
- Create: `app/(dashboard)/sms-templates/[id]/page.tsx`
- Create: `components/sms-editor/SMSEditorPage.tsx`
- Create: `components/sms-editor/SMSPreview.tsx`

- [ ] **Step 1: Create `components/sms-editor/SMSPreview.tsx`**

```typescript
'use client'

import { replaceVariables } from '@/lib/sms-utils'

interface SMSPreviewProps {
  message: string
  contactName?: string
}

export function SMSPreview({ message, contactName = 'Business' }: SMSPreviewProps) {
  const now = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })
  const preview = replaceVariables(message, {
    company: 'TemplateHub', otp: '123456', minutes: '5',
    amount: '$99', due_date: 'Mar 15', name: 'John',
    ref_number: 'TXN-789', date: 'Mar 10', order_id: '#1234',
    link: 'https://example.com',
  })

  return (
    <div className="flex items-center justify-center h-full p-6">
      <div className="relative w-[280px]">
        <div className="bg-[#1a1a2e] rounded-[40px] p-2.5 shadow-2xl">
          <div className="rounded-[32px] overflow-hidden bg-[#f5f5f5] dark:bg-[#2a2a2a]" style={{ height: '560px' }}>
            {/* Status bar */}
            <div className="flex items-center justify-between px-5 py-2 bg-[#1a1a2e] text-white text-[10px]">
              <span>9:41</span>
              <div className="flex gap-1"><span>▮▮▮▮</span></div>
            </div>

            {/* Messages header */}
            <div className="flex items-center gap-2.5 px-3 py-2.5 bg-[#2196f3]">
              <div className="h-7 w-7 rounded-full bg-[#1565c0] flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                {contactName.charAt(0)}
              </div>
              <div>
                <p className="text-white text-xs font-semibold">{contactName}</p>
                <p className="text-blue-200 text-[10px]">SMS</p>
              </div>
            </div>

            {/* Chat */}
            <div className="px-3 py-4 space-y-3" style={{ background: '#f5f5f5' }}>
              <div className="flex justify-center">
                <span className="text-[10px] text-[#999] bg-[#e0e0e0] px-2 py-0.5 rounded-full">{now}</span>
              </div>
              <div className="flex justify-start">
                <div className="max-w-[220px] bg-white rounded-lg rounded-tl-none px-3 py-2 shadow-sm border border-[#e0e0e0]">
                  <p className="text-[#1a1a1a] text-xs leading-relaxed break-words whitespace-pre-wrap">{preview || 'Your SMS message will appear here...'}</p>
                  <p className="text-[#999] text-[9px] mt-1 text-right">{now}</p>
                </div>
              </div>
            </div>

            {/* Input */}
            <div className="absolute bottom-4 left-3 right-3 flex items-center gap-2">
              <div className="flex-1 bg-white rounded-full px-3 py-1.5 border border-[#e0e0e0]">
                <p className="text-[10px] text-[#999]">Text Message</p>
              </div>
              <div className="h-7 w-7 rounded-full bg-[#2196f3] flex items-center justify-center flex-shrink-0">
                <span className="text-white text-xs">➤</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Create `components/sms-editor/SMSEditorPage.tsx`**

```typescript
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, Save, SendHorizontal, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { SMSPreview } from './SMSPreview'
import { useTemplates } from '@/lib/store/TemplateContext'
import { SMSTemplate } from '@/lib/store/types'
import { generateId, extractVariables } from '@/lib/utils'
import { calculateSMSSegments } from '@/lib/sms-utils'
import { toast } from 'sonner'
import Link from 'next/link'
import { cn } from '@/lib/utils'

const smsSchema = z.object({
  name: z.string().min(1, 'Required'),
  message: z.string().min(1, 'Message is required').max(918, 'Max 918 characters (6 SMS segments)'),
})
type SMSFormData = z.infer<typeof smsSchema>

interface SMSEditorPageProps {
  templateId?: string
}

const VARIABLES = ['company', 'otp', 'minutes', 'name', 'amount', 'due_date', 'ref_number', 'date', 'order_id', 'link']

export function SMSEditorPage({ templateId }: SMSEditorPageProps) {
  const router = useRouter()
  const { state, dispatch } = useTemplates()
  const existing = templateId ? state.smsTemplates.find(t => t.id === templateId) : undefined
  const [isSaving, setIsSaving] = useState(false)
  const [activeTab, setActiveTab] = useState<'editor' | 'preview'>('editor')

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<SMSFormData>({
    resolver: zodResolver(smsSchema),
    defaultValues: {
      name: existing?.name ?? '',
      message: existing?.message ?? 'Your {{company}} verification code is {{otp}}. Valid for {{minutes}} minutes.',
    },
  })

  const message = watch('message')
  const { characterCount, segments, isUnicode } = calculateSMSSegments(message)
  const variables = extractVariables(message)

  const maxSingle = isUnicode ? 70 : 160
  const charProgress = (characterCount / maxSingle) * 100

  const insertVariable = (variable: string) => {
    const textarea = document.getElementById('sms-message') as HTMLTextAreaElement
    if (!textarea) return
    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const newValue = message.slice(0, start) + `{{${variable}}}` + message.slice(end)
    setValue('message', newValue)
    setTimeout(() => { textarea.selectionStart = textarea.selectionEnd = start + variable.length + 4; textarea.focus() }, 0)
  }

  const save = async (status: 'draft' | 'active') => {
    handleSubmit((data) => {
      setIsSaving(true)
      setTimeout(() => {
        const { characterCount, segments } = calculateSMSSegments(data.message)
        const now = new Date().toISOString()
        const template: SMSTemplate = {
          id: existing?.id ?? generateId('sms'),
          channel: 'sms',
          status,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
          characterCount,
          segments,
          variables,
          ...data,
        }
        if (existing) dispatch({ type: 'UPDATE_SMS', payload: template })
        else dispatch({ type: 'ADD_SMS', payload: template })
        setIsSaving(false)
        toast.success(status === 'active' ? 'Template published!' : 'Draft saved')
        router.push('/sms-templates')
      }, 800)
    })()
  }

  const EditorPanel = (
    <div className="space-y-4 p-4 overflow-y-auto h-full">
      <div className="space-y-1.5">
        <Label className="text-xs font-medium">Template Name *</Label>
        <Input className="h-8 text-sm" placeholder="e.g. OTP Verification" {...register('name')} />
        {errors.name && <p className="text-destructive text-xs">{errors.name.message}</p>}
      </div>

      {/* Variables */}
      <div className="space-y-2">
        <Label className="text-xs font-medium">Insert Variable</Label>
        <div className="flex flex-wrap gap-1.5">
          {VARIABLES.map((v) => (
            <button key={v} type="button" onClick={() => insertVariable(v)} className="inline-flex items-center px-2 py-0.5 rounded border border-violet-200 bg-violet-50 text-violet-700 text-xs font-mono hover:bg-violet-100 transition-colors dark:bg-violet-900/20 dark:text-violet-400 dark:border-violet-800">
              {`{{${v}}}`}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label className="text-xs font-medium">Message *</Label>
          <span className={cn('text-xs font-mono', characterCount > maxSingle * 0.9 ? 'text-amber-500' : 'text-muted-foreground')}>
            {characterCount} chars
          </span>
        </div>
        <Textarea
          id="sms-message"
          className="min-h-[140px] text-sm font-mono resize-none"
          placeholder="Your {{company}} verification code is {{otp}}."
          {...register('message')}
        />
        {errors.message && <p className="text-destructive text-xs">{errors.message.message}</p>}

        {/* SMS stats */}
        <div className="bg-muted/50 rounded-lg p-3 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Characters</span>
            <span className="font-mono font-medium">{characterCount} / {maxSingle}</span>
          </div>
          <div className="h-1 bg-muted rounded-full overflow-hidden">
            <div
              className={cn('h-full rounded-full transition-all', characterCount > maxSingle ? 'bg-destructive' : characterCount > maxSingle * 0.8 ? 'bg-amber-500' : 'bg-violet-500')}
              style={{ width: `${Math.min(charProgress, 100)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">SMS Segments</span>
            <span className="font-mono font-medium">{segments}</span>
          </div>
          {isUnicode && (
            <div className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
              <Info className="h-3 w-3 flex-shrink-0" />
              <span>Message contains Unicode characters (max {70} chars per segment)</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )

  return (
    <div className="flex flex-col h-[calc(100vh-56px)]">
      {/* Header */}
      <div className="flex-shrink-0 flex items-center justify-between px-6 py-3 border-b border-border bg-background">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
            <Link href="/sms-templates"><ArrowLeft className="h-4 w-4" /></Link>
          </Button>
          <div>
            <h1 className="text-sm font-semibold">{existing ? 'Edit SMS Template' : 'Create SMS Template'}</h1>
            <p className="text-xs text-muted-foreground">SMS editor with character counter and phone preview</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs" onClick={() => save('draft')} disabled={isSaving}><Save className="h-3.5 w-3.5" /> Save Draft</Button>
          <Button size="sm" className="h-8 gap-1.5 text-xs bg-violet-600 hover:bg-violet-700 text-white" onClick={() => save('active')} disabled={isSaving}>
            {isSaving ? <span className="animate-spin h-3.5 w-3.5 border-2 border-white/30 border-t-white rounded-full" /> : <SendHorizontal className="h-3.5 w-3.5" />}
            Publish
          </Button>
        </div>
      </div>

      {/* Desktop */}
      <div className="flex-1 min-h-0 hidden lg:grid grid-cols-2">
        <div className="border-r border-border overflow-y-auto">{EditorPanel}</div>
        <div className="bg-muted/20"><SMSPreview message={message} /></div>
      </div>

      {/* Mobile */}
      <div className="flex-1 min-h-0 lg:hidden flex flex-col">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'editor' | 'preview')} className="flex flex-col h-full">
          <TabsList className="mx-4 mt-3 w-auto self-start">
            <TabsTrigger value="editor" className="text-xs">Editor</TabsTrigger>
            <TabsTrigger value="preview" className="text-xs">Preview</TabsTrigger>
          </TabsList>
          <TabsContent value="editor" className="flex-1 min-h-0 mt-0 overflow-y-auto">{EditorPanel}</TabsContent>
          <TabsContent value="preview" className="flex-1 min-h-0 mt-0 bg-muted/20"><SMSPreview message={message} /></TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Create route pages**

`app/(dashboard)/sms-templates/new/page.tsx`:
```typescript
import { SMSEditorPage } from '@/components/sms-editor/SMSEditorPage'
export default function NewSMSPage() { return <SMSEditorPage /> }
```

`app/(dashboard)/sms-templates/[id]/page.tsx`:
```typescript
import { SMSEditorPage } from '@/components/sms-editor/SMSEditorPage'
export default function EditSMSPage({ params }: { params: { id: string } }) { return <SMSEditorPage templateId={params.id} /> }
```

---

## Task 17: Validations + Polish

**Files:**
- Create: `lib/validations/email-template.ts`
- Verify: `app/globals.css` scroll and focus styles
- Review: all pages for missing focus states, aria-labels

- [ ] **Step 1: Create `lib/validations/email-template.ts`**

```typescript
import { z } from 'zod'

export const emailTemplateSchema = z.object({
  name: z.string().min(1, 'Template name is required').max(100, 'Max 100 characters'),
  subject: z.string().min(1, 'Subject is required').max(255, 'Max 255 characters'),
  fromName: z.string().max(100).optional(),
  fromEmail: z.string().email('Enter a valid email').optional().or(z.literal('')),
  previewText: z.string().max(255).optional(),
  htmlContent: z.string().min(1, 'HTML content is required'),
  status: z.enum(['active', 'draft', 'archived']).default('draft'),
})

export type EmailTemplateFormData = z.infer<typeof emailTemplateSchema>
```

- [ ] **Step 2: Audit focus rings** — in `globals.css`, verify focus styles are visible:

```css
/* Add to @layer base in globals.css */
:focus-visible {
  outline: 2px solid rgb(var(--ring));
  outline-offset: 2px;
}
```

- [ ] **Step 3: Add `prefers-reduced-motion` to globals.css**

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

- [ ] **Step 4: Final visual verification checklist**

Run `npm run dev` and manually verify:
- [ ] Login → redirect → dashboard shell visible
- [ ] Sidebar active state animated correctly on route change
- [ ] Dashboard: 4 metric cards, donut chart, recent templates table
- [ ] Email list: table with all 5 mock templates, search, filter, sort work
- [ ] Email editor: Monaco loads, HTML update → preview updates live, device toggle works
- [ ] Variable panel: click variable → inserts at cursor position
- [ ] WhatsApp list: table with 4 templates
- [ ] WhatsApp editor: message textarea → phone preview updates live with bold/italic formatting
- [ ] SMS list: table shows char count + segments
- [ ] SMS editor: character counter updates, segment count updates, progress bar changes color near limit
- [ ] Delete modal: opens animated, loading state during delete, template removed from list
- [ ] Duplicate: adds copy with "(Copy)" suffix to list
- [ ] Archive: status changes to Archived
- [ ] Toast notifications appear bottom-right for all actions
- [ ] Dark mode toggle: all surfaces flip correctly
- [ ] Mobile (375px): sidebar becomes drawer, editor shows tabs, no horizontal scroll
- [ ] Tablet (768px): sidebar collapsible, editor tabs visible

- [ ] **Step 5: Run TypeScript check**

```bash
npx tsc --noEmit
```

Fix any type errors before considering done.

---

## Self-Review Against Spec

**Spec coverage check:**
- [x] Login page with split layout, form, animations — Task 7
- [x] Dashboard with metrics, chart, recent templates — Task 9
- [x] Email Templates list with CRUD — Tasks 10–11
- [x] Email editor with Monaco, live preview, variables, device selector — Task 12
- [x] WhatsApp list + editor with phone preview — Tasks 13–14
- [x] SMS list + editor with char counter + segments + phone preview — Tasks 15–16
- [x] Left sidebar with animated active state — Task 8
- [x] Header with breadcrumb, theme toggle, avatar — Task 8
- [x] Delete confirmation modal — Task 10
- [x] Toast notifications (Sonner) — integrated throughout
- [x] Dark mode — Task 6 (next-themes)
- [x] Responsive: mobile drawer, editor tabs — Task 8, all editors
- [x] Framer Motion page transitions — Task 6
- [x] Stagger animations on dashboard cards and template lists — Tasks 9–10
- [x] Mock data with realistic content — Task 3
- [x] localStorage persistence — Task 5
- [x] Skeleton loading states — Task 10 (EditorSkeleton, TableSkeleton)
- [x] Empty states — Task 10
- [x] Search, filter, sort, pagination not needed (mock data small enough) — Task 10

**Gaps identified and resolved:**
- Pagination: skipped — mock dataset is ≤5 items per channel, table fits. Add when backend integrated.
- Status change from table: handled via Archive action in dropdown. Direct status toggle not implemented — acceptable scope reduction for frontend demo.

---

## Execution Options

Plan saved. Two execution paths:

**1. Subagent-Driven (recommended)** — fresh subagent per task with review between tasks, fast parallelism, clean context per task.
Use `superpowers:subagent-driven-development`

**2. Inline Execution** — execute tasks in this session with checkpoints.
Use `superpowers:executing-plans`
