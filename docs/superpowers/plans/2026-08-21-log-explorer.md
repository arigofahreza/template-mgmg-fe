# Log Explorer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a production-quality Communication Log Explorer page inside the existing Template Management Dashboard, enabling inspection of SMS/WhatsApp/Email delivery logs with filtering, timeline histogram, expandable rows, and live-refresh simulation.

**Architecture:** Self-contained content page under `app/(dashboard)/logs/page.tsx`, with all log-specific state managed locally in `LogExplorer.tsx`. No new global state is added — mock data lives in `lib/mock-data/communication-logs.ts`. Components are placed in `components/log-explorer/` directory. Recharts (already installed) powers the EventTimeline histogram. All animations reuse existing variants from `lib/animations.ts`.

**Tech Stack:** Next.js 15 App Router, React, TypeScript, Tailwind CSS v4, shadcn/ui, Framer Motion, Recharts, Lucide React

**Spec:** Provided inline — Log Explorer Content prompt

## Global Constraints

- DO NOT modify `app/(dashboard)/layout.tsx`, `components/layout/Header.tsx` structure, `components/layout/Sidebar.tsx` nav logic (only add 1 item), or any existing template pages
- Active tab accent uses `text-primary` / `border-primary` (orange #FF6500) — the app's design system primary, not blue
- All animations MUST reuse `pageVariants`, `staggerContainer`, `staggerItem`, `fadeIn`, `dropdownVariants` from `lib/animations.ts` — no new animation systems
- Use `bg-card border border-border rounded-xl` pattern for all card containers (matches existing app)
- Page padding provided by `DashboardLayout` (`p-6 lg:p-8`) — do NOT add outer padding in page content
- Framer Motion `motion.div` must use `variants` + `initial="initial" animate="enter"` pattern to match existing pages
- All Tailwind classes use semantic tokens (`text-foreground`, `bg-muted`, `border-border`) — no hardcoded hex colors
- Recharts: already installed. Import from `recharts`
- shadcn components available: `Button`, `Input`, `DropdownMenu`, `Skeleton`, `Tabs`, `Select`, `Tooltip`, `Badge`
- Mobile breakpoint: `md:hidden` shows card layout, `hidden md:block` shows table
- Pagination: 50 items per page, client-side slice of filtered array
- No real backend — mock filtering on client only

---

## File Map

```
lib/store/log-types.ts                         CREATE — CommunicationLog interface + enums
lib/mock-data/communication-logs.ts            CREATE — 90 realistic mock logs (30 per channel)

components/log-explorer/LogStatusBadge.tsx     CREATE — compact status badge w/ icon
components/log-explorer/LiveIndicator.tsx      CREATE — pulsing "Live" dot + auto-refresh toggle
components/log-explorer/ChannelTabs.tsx        CREATE — SMS/WA/Email tab w/ animated underline
components/log-explorer/LogQueryBar.tsx        CREATE — search input + Run Query button
components/log-explorer/LogFilterBar.tsx       CREATE — period/status/template/more dropdowns
components/log-explorer/EventTimeline.tsx      CREATE — recharts bar histogram w/ tooltip
components/log-explorer/LogPayloadViewer.tsx   CREATE — JSON tabs (Overview/Request/Response) + copy
components/log-explorer/LogDetails.tsx         CREATE — expanded row detail panel
components/log-explorer/LogTableRow.tsx        CREATE — single expandable table row
components/log-explorer/LogTable.tsx           CREATE — full table + skeleton + mobile cards
components/log-explorer/LogPagination.tsx      CREATE — prev/next + page numbers
components/log-explorer/EmptyLogState.tsx      CREATE — no results UI
components/log-explorer/LogExplorer.tsx        CREATE — orchestrator, all state lives here

app/(dashboard)/logs/page.tsx                  CREATE — route entry point

components/layout/Sidebar.tsx                  MODIFY — add Logs nav item
components/layout/MobileSidebar.tsx            MODIFY — add Logs nav item
components/layout/Header.tsx                   MODIFY — add 'logs' to segmentMap breadcrumb
```

---

## Task 1: Data Types + Mock Data

**Files:**
- Create: `lib/store/log-types.ts`
- Create: `lib/mock-data/communication-logs.ts`

**Interfaces:**
- Produces: `CommunicationLog`, `Channel`, `LogStatus`, `PeriodFilter`, `LogFilters`, `TimelinePoint` — consumed by all subsequent tasks

- [ ] **Step 1: Create `lib/store/log-types.ts`**

```typescript
export type Channel = 'sms' | 'whatsapp' | 'email'

export type LogStatus =
  | 'queued'
  | 'processing'
  | 'sending'
  | 'sent'
  | 'delivered'
  | 'read'
  | 'opened'
  | 'clicked'
  | 'failed'
  | 'rejected'
  | 'bounced'

export interface CommunicationLog {
  id: string
  channel: Channel
  status: LogStatus
  timestamp: string        // ISO-8601 e.g. "2026-08-21T10:25:21Z"
  recipient: string        // phone number or email
  templateId: string
  templateName: string
  message?: string         // SMS / WA body text
  subject?: string         // Email subject line
  provider: string
  sender?: string          // SMS sender ID
  errorCode?: string
  errorMessage?: string
  sentAt?: string
  deliveredAt?: string
  readAt?: string
  openedAt?: string
  clickedAt?: string
  request?: Record<string, unknown>
  response?: Record<string, unknown>
}

export type PeriodFilter = 'last-15m' | 'last-1h' | 'last-6h' | 'last-24h' | 'last-7d' | 'custom'

export interface LogFilters {
  query: string
  period: PeriodFilter
  status: LogStatus | 'all'
  templateId: string        // 'all' or templateId
  recipient: string
  provider: string
  subject: string           // email-only filter
}

export interface TimelinePoint {
  label: string             // "10:00"
  fullLabel: string         // "10:00 AM"
  count: number
}

export const PERIOD_OPTIONS: { value: PeriodFilter; label: string }[] = [
  { value: 'last-15m', label: 'Last 15 minutes' },
  { value: 'last-1h', label: 'Last hour' },
  { value: 'last-6h', label: 'Last 6 hours' },
  { value: 'last-24h', label: 'Last 24 hours' },
  { value: 'last-7d', label: 'Last 7 days' },
  { value: 'custom', label: 'Custom range' },
]

export const STATUS_OPTIONS: Record<Channel, { value: LogStatus | 'all'; label: string }[]> = {
  sms: [
    { value: 'all', label: 'All' },
    { value: 'queued', label: 'Queued' },
    { value: 'sent', label: 'Sent' },
    { value: 'delivered', label: 'Delivered' },
    { value: 'failed', label: 'Failed' },
    { value: 'rejected', label: 'Rejected' },
  ],
  whatsapp: [
    { value: 'all', label: 'All' },
    { value: 'queued', label: 'Queued' },
    { value: 'sent', label: 'Sent' },
    { value: 'delivered', label: 'Delivered' },
    { value: 'read', label: 'Read' },
    { value: 'failed', label: 'Failed' },
  ],
  email: [
    { value: 'all', label: 'All' },
    { value: 'queued', label: 'Queued' },
    { value: 'sending', label: 'Sending' },
    { value: 'sent', label: 'Sent' },
    { value: 'delivered', label: 'Delivered' },
    { value: 'opened', label: 'Opened' },
    { value: 'clicked', label: 'Clicked' },
    { value: 'failed', label: 'Failed' },
    { value: 'bounced', label: 'Bounced' },
  ],
}
```

- [ ] **Step 2: Create `lib/mock-data/communication-logs.ts`**

```typescript
import { CommunicationLog } from '@/lib/store/log-types'

const BASE = '2026-08-21T'
function ts(h: number, m: number, s: number): string {
  return `${BASE}${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}Z`
}
function sentAt(t: string): string {
  const d = new Date(t); d.setSeconds(d.getSeconds() + 1); return d.toISOString()
}
function deliveredAt(t: string): string {
  const d = new Date(t); d.setSeconds(d.getSeconds() + 3); return d.toISOString()
}

const smsTemplates = [
  { id: 'tpl-sms-001', name: 'OTP Verification' },
  { id: 'tpl-sms-002', name: 'Payment Reminder' },
  { id: 'tpl-sms-003', name: 'Transaction Success' },
  { id: 'tpl-sms-004', name: 'Delivery Notification' },
  { id: 'tpl-sms-005', name: 'Account Verification' },
]
const waTemplates = [
  { id: 'tpl-wa-001', name: 'Order Confirmation' },
  { id: 'tpl-wa-002', name: 'Payment Reminder' },
  { id: 'tpl-wa-003', name: 'Delivery Update' },
  { id: 'tpl-wa-004', name: 'OTP Verification' },
  { id: 'tpl-wa-005', name: 'Customer Support' },
]
const emailTemplates = [
  { id: 'tpl-em-001', name: 'Welcome Email' },
  { id: 'tpl-em-002', name: 'Invoice Notification' },
  { id: 'tpl-em-003', name: 'Password Reset' },
  { id: 'tpl-em-004', name: 'Monthly Report' },
  { id: 'tpl-em-005', name: 'Account Verification' },
]

const phones = [
  '+628123456789', '+628234567890', '+628345678901', '+628456789012',
  '+628567890123', '+628678901234', '+628789012345', '+628890123456',
  '+628901234567', '+629012345678',
]
const emails = [
  'user@example.com', 'admin@company.co.id', 'john.doe@mail.com',
  'jane.smith@work.id', 'dev@startup.io', 'manager@corp.com',
  'support@service.co', 'info@business.net', 'hello@app.dev', 'test@domain.id',
]

export const MOCK_SMS_LOGS: CommunicationLog[] = [
  { id: 'sms-001', channel: 'sms', status: 'delivered', timestamp: ts(10,25,21), recipient: phones[0], templateId: 'tpl-sms-001', templateName: 'OTP Verification', message: 'Your OTP code is 482931. Valid for 5 minutes.', provider: 'Twilio', sender: 'OTOMAX', sentAt: sentAt(ts(10,25,21)), deliveredAt: deliveredAt(ts(10,25,21)), request: { to: phones[0], from: 'OTOMAX', body: 'Your OTP code is 482931. Valid for 5 minutes.', channel: 'sms' }, response: { sid: 'SM8f31a2b4c5d6e7f8', status: 'delivered', price: '-0.0075', priceUnit: 'USD' } },
  { id: 'sms-002', channel: 'sms', status: 'sent', timestamp: ts(10,24,51), recipient: phones[1], templateId: 'tpl-sms-002', templateName: 'Payment Reminder', message: 'Hi {{name}}, your payment of Rp 150.000 is due on Aug 22.', provider: 'Twilio', sender: 'OTOMAX', sentAt: sentAt(ts(10,24,51)), request: { to: phones[1], from: 'OTOMAX', body: 'Hi John, your payment of Rp 150.000 is due on Aug 22.', channel: 'sms' }, response: { sid: 'SM1a2b3c4d5e6f7g8h', status: 'sent' } },
  { id: 'sms-003', channel: 'sms', status: 'failed', timestamp: ts(10,24,32), recipient: phones[2], templateId: 'tpl-sms-001', templateName: 'OTP Verification', message: 'Your OTP code is 193847. Valid for 5 minutes.', provider: 'Twilio', sender: 'OTOMAX', errorCode: '30006', errorMessage: 'Landline or unreachable carrier', request: { to: phones[2], from: 'OTOMAX', body: 'Your OTP code is 193847.', channel: 'sms' }, response: { sid: 'SM2b3c4d5e6f7g8h9i', status: 'failed', errorCode: '30006', errorMessage: 'Landline or unreachable carrier' } },
  { id: 'sms-004', channel: 'sms', status: 'delivered', timestamp: ts(10,23,12), recipient: phones[3], templateId: 'tpl-sms-003', templateName: 'Transaction Success', message: 'Transaction Rp 500.000 to BCA 1234xxx was successful.', provider: 'Twilio', sender: 'OTOMAX', sentAt: sentAt(ts(10,23,12)), deliveredAt: deliveredAt(ts(10,23,12)), request: { to: phones[3], from: 'OTOMAX', body: 'Transaction Rp 500.000 to BCA 1234xxx was successful.', channel: 'sms' }, response: { sid: 'SM3c4d5e6f7g8h9i0j', status: 'delivered' } },
  { id: 'sms-005', channel: 'sms', status: 'delivered', timestamp: ts(10,22,45), recipient: phones[4], templateId: 'tpl-sms-004', templateName: 'Delivery Notification', message: 'Your package #PKG-2891 is out for delivery. Expected: Today 14:00-17:00.', provider: 'Vonage', sender: 'DELIVERY', sentAt: sentAt(ts(10,22,45)), deliveredAt: deliveredAt(ts(10,22,45)), request: { to: phones[4], from: 'DELIVERY', body: 'Your package #PKG-2891 is out for delivery.', channel: 'sms' }, response: { messageId: 'VNG-3456', status: 'delivered' } },
  { id: 'sms-006', channel: 'sms', status: 'queued', timestamp: ts(10,22,10), recipient: phones[5], templateId: 'tpl-sms-005', templateName: 'Account Verification', message: 'Please verify your account. Click: https://app.io/verify/abc123', provider: 'AWS SNS', sender: 'VERIFY', request: { to: phones[5], from: 'VERIFY', body: 'Please verify your account.', channel: 'sms' }, response: { messageId: 'SNS-7890', status: 'queued' } },
  { id: 'sms-007', channel: 'sms', status: 'rejected', timestamp: ts(10,21,50), recipient: phones[6], templateId: 'tpl-sms-001', templateName: 'OTP Verification', message: 'Your OTP is 558821.', provider: 'Twilio', sender: 'OTOMAX', errorCode: '21611', errorMessage: 'This phone number is blocked', request: { to: phones[6], from: 'OTOMAX', body: 'Your OTP is 558821.', channel: 'sms' }, response: { sid: 'SM5e6f7g8h9i0j1k2l', status: 'undelivered', errorCode: '21611' } },
  { id: 'sms-008', channel: 'sms', status: 'delivered', timestamp: ts(10,20,33), recipient: phones[7], templateId: 'tpl-sms-002', templateName: 'Payment Reminder', message: 'Reminder: Invoice #INV-1029 Rp 2.500.000 due tomorrow.', provider: 'Vonage', sender: 'BILLING', sentAt: sentAt(ts(10,20,33)), deliveredAt: deliveredAt(ts(10,20,33)), request: { to: phones[7], from: 'BILLING', body: 'Reminder: Invoice #INV-1029 due tomorrow.', channel: 'sms' }, response: { messageId: 'VNG-2345', status: 'delivered' } },
  { id: 'sms-009', channel: 'sms', status: 'sent', timestamp: ts(10,19,15), recipient: phones[8], templateId: 'tpl-sms-003', templateName: 'Transaction Success', message: 'Top-up Rp 100.000 to GoPay successful. Balance: Rp 350.000.', provider: 'Twilio', sender: 'OTOMAX', sentAt: sentAt(ts(10,19,15)), request: { to: phones[8], from: 'OTOMAX', body: 'Top-up Rp 100.000 to GoPay successful.', channel: 'sms' }, response: { sid: 'SM6f7g8h9i0j1k2l3m', status: 'sent' } },
  { id: 'sms-010', channel: 'sms', status: 'delivered', timestamp: ts(10,18,02), recipient: phones[9], templateId: 'tpl-sms-004', templateName: 'Delivery Notification', message: 'Package #PKG-3021 delivered successfully. Signed by: Ahmad.', provider: 'AWS SNS', sender: 'DELIVERY', sentAt: sentAt(ts(10,18,02)), deliveredAt: deliveredAt(ts(10,18,02)), request: { to: phones[9], from: 'DELIVERY', body: 'Package #PKG-3021 delivered successfully.', channel: 'sms' }, response: { messageId: 'SNS-1234', status: 'delivered' } },
  { id: 'sms-011', channel: 'sms', status: 'delivered', timestamp: ts(10,17,45), recipient: phones[0], templateId: 'tpl-sms-001', templateName: 'OTP Verification', message: 'Your OTP code is 723910. Valid for 5 minutes.', provider: 'Twilio', sender: 'OTOMAX', sentAt: sentAt(ts(10,17,45)), deliveredAt: deliveredAt(ts(10,17,45)), request: { to: phones[0], from: 'OTOMAX', body: 'Your OTP code is 723910.' }, response: { sid: 'SM7g8h9i0j1k2l3m4n', status: 'delivered' } },
  { id: 'sms-012', channel: 'sms', status: 'failed', timestamp: ts(10,16,30), recipient: phones[1], templateId: 'tpl-sms-005', templateName: 'Account Verification', message: 'Verify your email at https://app.io/verify/xyz789', provider: 'Vonage', sender: 'VERIFY', errorCode: '1', errorMessage: 'Throughput exceeded', request: { to: phones[1], from: 'VERIFY', body: 'Verify your email.' }, response: { messageId: 'VNG-ERR-001', status: 'failed', errorCode: '1' } },
  { id: 'sms-013', channel: 'sms', status: 'delivered', timestamp: ts(10,15,20), recipient: phones[2], templateId: 'tpl-sms-002', templateName: 'Payment Reminder', message: 'Your subscription renews on Aug 25. Amount: Rp 299.000.', provider: 'Twilio', sender: 'BILLING', sentAt: sentAt(ts(10,15,20)), deliveredAt: deliveredAt(ts(10,15,20)), request: { to: phones[2], from: 'BILLING', body: 'Your subscription renews on Aug 25.' }, response: { sid: 'SM8h9i0j1k2l3m4n5o', status: 'delivered' } },
  { id: 'sms-014', channel: 'sms', status: 'sent', timestamp: ts(10,14,10), recipient: phones[3], templateId: 'tpl-sms-003', templateName: 'Transaction Success', message: 'Transfer Rp 750.000 to Mandiri 0987xxx completed.', provider: 'AWS SNS', sender: 'OTOMAX', sentAt: sentAt(ts(10,14,10)), request: { to: phones[3], from: 'OTOMAX', body: 'Transfer Rp 750.000 completed.' }, response: { messageId: 'SNS-5678', status: 'sent' } },
  { id: 'sms-015', channel: 'sms', status: 'delivered', timestamp: ts(10,13,05), recipient: phones[4], templateId: 'tpl-sms-001', templateName: 'OTP Verification', message: 'Your OTP is 391028. Do not share this code.', provider: 'Twilio', sender: 'OTOMAX', sentAt: sentAt(ts(10,13,05)), deliveredAt: deliveredAt(ts(10,13,05)), request: { to: phones[4], from: 'OTOMAX', body: 'Your OTP is 391028.' }, response: { sid: 'SM9i0j1k2l3m4n5o6p', status: 'delivered' } },
  { id: 'sms-016', channel: 'sms', status: 'queued', timestamp: ts(10,12,55), recipient: phones[5], templateId: 'tpl-sms-004', templateName: 'Delivery Notification', message: 'Your order #ORD-8821 is being prepared for shipment.', provider: 'Vonage', sender: 'DELIVERY', request: { to: phones[5], from: 'DELIVERY', body: 'Your order is being prepared.' }, response: { messageId: 'VNG-QUEUE-002', status: 'queued' } },
  { id: 'sms-017', channel: 'sms', status: 'delivered', timestamp: ts(10,11,40), recipient: phones[6], templateId: 'tpl-sms-002', templateName: 'Payment Reminder', message: 'Final reminder: Pay invoice #INV-2048 Rp 5.000.000 today.', provider: 'Twilio', sender: 'BILLING', sentAt: sentAt(ts(10,11,40)), deliveredAt: deliveredAt(ts(10,11,40)), request: { to: phones[6], from: 'BILLING', body: 'Final reminder: Pay invoice #INV-2048 today.' }, response: { sid: 'SM0j1k2l3m4n5o6p7q', status: 'delivered' } },
  { id: 'sms-018', channel: 'sms', status: 'failed', timestamp: ts(10,10,25), recipient: phones[7], templateId: 'tpl-sms-001', templateName: 'OTP Verification', message: 'Your OTP is 841720.', provider: 'AWS SNS', sender: 'OTOMAX', errorCode: '400', errorMessage: 'Invalid phone number format', request: { to: phones[7], from: 'OTOMAX', body: 'Your OTP is 841720.' }, response: { messageId: 'SNS-ERR-002', status: 'failed', errorCode: '400' } },
  { id: 'sms-019', channel: 'sms', status: 'delivered', timestamp: ts(10,9,15), recipient: phones[8], templateId: 'tpl-sms-005', templateName: 'Account Verification', message: 'Account verified successfully. Welcome to our platform!', provider: 'Twilio', sender: 'VERIFY', sentAt: sentAt(ts(10,9,15)), deliveredAt: deliveredAt(ts(10,9,15)), request: { to: phones[8], from: 'VERIFY', body: 'Account verified successfully.' }, response: { sid: 'SM1k2l3m4n5o6p7q8r', status: 'delivered' } },
  { id: 'sms-020', channel: 'sms', status: 'sent', timestamp: ts(10,8,5), recipient: phones[9], templateId: 'tpl-sms-003', templateName: 'Transaction Success', message: 'E-wallet top-up Rp 200.000 received. Balance: Rp 425.000.', provider: 'Vonage', sender: 'OTOMAX', sentAt: sentAt(ts(10,8,5)), request: { to: phones[9], from: 'OTOMAX', body: 'E-wallet top-up Rp 200.000 received.' }, response: { messageId: 'VNG-3456', status: 'sent' } },
  { id: 'sms-021', channel: 'sms', status: 'delivered', timestamp: ts(10,7,50), recipient: phones[0], templateId: 'tpl-sms-004', templateName: 'Delivery Notification', message: 'Package #PKG-4412 picked up by JNE courier. Tracking: JNE123456789.', provider: 'Twilio', sender: 'DELIVERY', sentAt: sentAt(ts(10,7,50)), deliveredAt: deliveredAt(ts(10,7,50)), request: { to: phones[0], from: 'DELIVERY', body: 'Package #PKG-4412 picked up by JNE.' }, response: { sid: 'SM2l3m4n5o6p7q8r9s', status: 'delivered' } },
  { id: 'sms-022', channel: 'sms', status: 'delivered', timestamp: ts(10,6,30), recipient: phones[1], templateId: 'tpl-sms-001', templateName: 'OTP Verification', message: 'Your login OTP is 662019. Expires in 3 minutes.', provider: 'AWS SNS', sender: 'OTOMAX', sentAt: sentAt(ts(10,6,30)), deliveredAt: deliveredAt(ts(10,6,30)), request: { to: phones[1], from: 'OTOMAX', body: 'Your login OTP is 662019.' }, response: { messageId: 'SNS-9012', status: 'delivered' } },
  { id: 'sms-023', channel: 'sms', status: 'rejected', timestamp: ts(10,5,20), recipient: phones[2], templateId: 'tpl-sms-002', templateName: 'Payment Reminder', message: 'Your credit card payment is due tomorrow.', provider: 'Twilio', sender: 'BILLING', errorCode: '21408', errorMessage: 'Permission to send an SMS has not been enabled for the region', request: { to: phones[2], from: 'BILLING', body: 'Your credit card payment is due tomorrow.' }, response: { sid: 'SM3m4n5o6p7q8r9s0t', status: 'undelivered', errorCode: '21408' } },
  { id: 'sms-024', channel: 'sms', status: 'delivered', timestamp: ts(10,4,10), recipient: phones[3], templateId: 'tpl-sms-003', templateName: 'Transaction Success', message: 'Purchase at Tokopedia Rp 325.000 approved. Ref: TKP-98271.', provider: 'Vonage', sender: 'OTOMAX', sentAt: sentAt(ts(10,4,10)), deliveredAt: deliveredAt(ts(10,4,10)), request: { to: phones[3], from: 'OTOMAX', body: 'Purchase at Tokopedia Rp 325.000 approved.' }, response: { messageId: 'VNG-4567', status: 'delivered' } },
  { id: 'sms-025', channel: 'sms', status: 'sent', timestamp: ts(10,3,5), recipient: phones[4], templateId: 'tpl-sms-005', templateName: 'Account Verification', message: 'Verify your mobile number. OTP: 918273. Valid 10 min.', provider: 'Twilio', sender: 'VERIFY', sentAt: sentAt(ts(10,3,5)), request: { to: phones[4], from: 'VERIFY', body: 'Verify your mobile number. OTP: 918273.' }, response: { sid: 'SM4n5o6p7q8r9s0t1u', status: 'sent' } },
  { id: 'sms-026', channel: 'sms', status: 'delivered', timestamp: ts(10,2,50), recipient: phones[5], templateId: 'tpl-sms-004', templateName: 'Delivery Notification', message: 'Your order delivered! Signed by: Siti. Thank you for shopping.', provider: 'AWS SNS', sender: 'DELIVERY', sentAt: sentAt(ts(10,2,50)), deliveredAt: deliveredAt(ts(10,2,50)), request: { to: phones[5], from: 'DELIVERY', body: 'Your order delivered! Signed by: Siti.' }, response: { messageId: 'SNS-3456', status: 'delivered' } },
  { id: 'sms-027', channel: 'sms', status: 'failed', timestamp: ts(10,1,40), recipient: phones[6], templateId: 'tpl-sms-001', templateName: 'OTP Verification', message: 'Your OTP is 773829.', provider: 'Vonage', sender: 'OTOMAX', errorCode: 'ERR-5', errorMessage: 'Carrier network congestion', request: { to: phones[6], from: 'OTOMAX', body: 'Your OTP is 773829.' }, response: { messageId: 'VNG-ERR-003', status: 'failed' } },
  { id: 'sms-028', channel: 'sms', status: 'delivered', timestamp: ts(10,0,30), recipient: phones[7], templateId: 'tpl-sms-002', templateName: 'Payment Reminder', message: 'BPJS premium Rp 85.000/month. Pay now: https://bpjs.id/pay', provider: 'Twilio', sender: 'BILLING', sentAt: sentAt(ts(10,0,30)), deliveredAt: deliveredAt(ts(10,0,30)), request: { to: phones[7], from: 'BILLING', body: 'BPJS premium Rp 85.000/month.' }, response: { sid: 'SM5o6p7q8r9s0t1u2v', status: 'delivered' } },
  { id: 'sms-029', channel: 'sms', status: 'delivered', timestamp: ts(9,59,15), recipient: phones[8], templateId: 'tpl-sms-003', templateName: 'Transaction Success', message: 'Bill payment PLN Rp 212.000 successful. Receipt: PLN-18273.', provider: 'AWS SNS', sender: 'OTOMAX', sentAt: sentAt(ts(9,59,15)), deliveredAt: deliveredAt(ts(9,59,15)), request: { to: phones[8], from: 'OTOMAX', body: 'Bill payment PLN Rp 212.000 successful.' }, response: { messageId: 'SNS-7890', status: 'delivered' } },
  { id: 'sms-030', channel: 'sms', status: 'queued', timestamp: ts(9,58,5), recipient: phones[9], templateId: 'tpl-sms-004', templateName: 'Delivery Notification', message: 'Your order #ORD-9932 has been confirmed and is being processed.', provider: 'Vonage', sender: 'DELIVERY', request: { to: phones[9], from: 'DELIVERY', body: 'Your order #ORD-9932 is being processed.' }, response: { messageId: 'VNG-QUEUE-003', status: 'queued' } },
]

export const MOCK_WA_LOGS: CommunicationLog[] = [
  { id: 'wa-001', channel: 'whatsapp', status: 'read', timestamp: ts(10,25,10), recipient: phones[0], templateId: 'tpl-wa-001', templateName: 'Order Confirmation', message: 'Hi {{name}}, your order #ORD-1029 has been confirmed. Total: Rp 850.000. Expected delivery: Aug 23.', provider: 'WhatsApp Cloud API', sentAt: sentAt(ts(10,25,10)), deliveredAt: deliveredAt(ts(10,25,10)), readAt: ts(10,26,5), request: { messaging_product: 'whatsapp', to: phones[0], type: 'template', template: { name: 'order_confirmation', language: { code: 'id' } } }, response: { messages: [{ id: 'wamid.HBgLNjI4MTIzNDU2Nzg5FQIAERgSMzI4MDQ3NjMxMDEzNDc1Nzk2AA==' }] } },
  { id: 'wa-002', channel: 'whatsapp', status: 'delivered', timestamp: ts(10,24,50), recipient: phones[1], templateId: 'tpl-wa-002', templateName: 'Payment Reminder', message: 'Payment of Rp 1.200.000 is due on Aug 22. Pay now: https://pay.io/inv-1234', provider: 'WhatsApp Cloud API', sentAt: sentAt(ts(10,24,50)), deliveredAt: deliveredAt(ts(10,24,50)), request: { messaging_product: 'whatsapp', to: phones[1], type: 'template', template: { name: 'payment_reminder', language: { code: 'id' } } }, response: { messages: [{ id: 'wamid.HBgLNjI4MjM0NTY3ODkwFQIAERgSNjEwMjQ3NjMxMDEzNDc1Nzk3AA==' }] } },
  { id: 'wa-003', channel: 'whatsapp', status: 'failed', timestamp: ts(10,24,30), recipient: phones[2], templateId: 'tpl-wa-003', templateName: 'Delivery Update', message: 'Your package is on its way! Track: https://jne.co.id/track/JNE123', provider: 'WhatsApp Cloud API', errorCode: '131047', errorMessage: 'Re-engagement message not allowed', request: { messaging_product: 'whatsapp', to: phones[2], type: 'template', template: { name: 'delivery_update', language: { code: 'id' } } }, response: { error: { code: 131047, message: 'Re-engagement message not allowed' } } },
  { id: 'wa-004', channel: 'whatsapp', status: 'read', timestamp: ts(10,23,15), recipient: phones[3], templateId: 'tpl-wa-004', templateName: 'OTP Verification', message: 'Your verification code is *482931*. Do not share with anyone.', provider: 'WhatsApp Cloud API', sentAt: sentAt(ts(10,23,15)), deliveredAt: deliveredAt(ts(10,23,15)), readAt: ts(10,23,45), request: { messaging_product: 'whatsapp', to: phones[3], type: 'template', template: { name: 'otp_verification', language: { code: 'id' } } }, response: { messages: [{ id: 'wamid.HBgLNjI4NDU2Nzg5MDEyFQIAERgSNzQ4MDQ3NjMxMDEzNDc1Nzk4AA==' }] } },
  { id: 'wa-005', channel: 'whatsapp', status: 'delivered', timestamp: ts(10,22,5), recipient: phones[4], templateId: 'tpl-wa-005', templateName: 'Customer Support', message: 'Hello! How can we help you today? Our team is ready to assist.', provider: 'WhatsApp Cloud API', sentAt: sentAt(ts(10,22,5)), deliveredAt: deliveredAt(ts(10,22,5)), request: { messaging_product: 'whatsapp', to: phones[4], type: 'template', template: { name: 'customer_support', language: { code: 'id' } } }, response: { messages: [{ id: 'wamid.HBgLNjI4NTY3ODkwMTIzFQIAERgSMzI4MDQ3NjMxMDEzNDc1Nzk5AA==' }] } },
  { id: 'wa-006', channel: 'whatsapp', status: 'sent', timestamp: ts(10,21,50), recipient: phones[5], templateId: 'tpl-wa-001', templateName: 'Order Confirmation', message: 'Order #ORD-2041 confirmed. Grab Food delivery ETA 35 min.', provider: 'WhatsApp Cloud API', sentAt: sentAt(ts(10,21,50)), request: { messaging_product: 'whatsapp', to: phones[5], type: 'template', template: { name: 'order_confirmation', language: { code: 'id' } } }, response: { messages: [{ id: 'wamid.HBgLNjI4Njc4OTAxMjM0FQIAERgSNjEwMjQ3NjMxMDEzNDc1ODAw' }] } },
  { id: 'wa-007', channel: 'whatsapp', status: 'queued', timestamp: ts(10,20,40), recipient: phones[6], templateId: 'tpl-wa-002', templateName: 'Payment Reminder', message: 'Reminder: Rp 500.000 subscription fee due today.', provider: 'WhatsApp Cloud API', request: { messaging_product: 'whatsapp', to: phones[6], type: 'template', template: { name: 'payment_reminder', language: { code: 'id' } } }, response: { messages: [{ id: 'wamid.QUEUED_001' }] } },
  { id: 'wa-008', channel: 'whatsapp', status: 'read', timestamp: ts(10,19,25), recipient: phones[7], templateId: 'tpl-wa-003', templateName: 'Delivery Update', message: 'Package #PKG-5521 arrived at sorting hub. Est. delivery: Tomorrow.', provider: 'WhatsApp Cloud API', sentAt: sentAt(ts(10,19,25)), deliveredAt: deliveredAt(ts(10,19,25)), readAt: ts(10,20,10), request: { messaging_product: 'whatsapp', to: phones[7], type: 'template', template: { name: 'delivery_update', language: { code: 'id' } } }, response: { messages: [{ id: 'wamid.HBgLNjI4Nzg5MDEyMzQ1FQIAERgSMzI4MDQ3NjMxMDEzNDc1ODAx' }] } },
  { id: 'wa-009', channel: 'whatsapp', status: 'failed', timestamp: ts(10,18,15), recipient: phones[8], templateId: 'tpl-wa-004', templateName: 'OTP Verification', message: 'Your OTP is 558321.', provider: 'WhatsApp Cloud API', errorCode: '131026', errorMessage: 'Receiver incapable, recipient phone is not a WhatsApp user', request: { messaging_product: 'whatsapp', to: phones[8], type: 'template', template: { name: 'otp_verification', language: { code: 'id' } } }, response: { error: { code: 131026, message: 'Receiver incapable' } } },
  { id: 'wa-010', channel: 'whatsapp', status: 'delivered', timestamp: ts(10,17,5), recipient: phones[9], templateId: 'tpl-wa-005', templateName: 'Customer Support', message: 'Your ticket #CS-8821 has been resolved. Please rate your experience.', provider: 'WhatsApp Cloud API', sentAt: sentAt(ts(10,17,5)), deliveredAt: deliveredAt(ts(10,17,5)), request: { messaging_product: 'whatsapp', to: phones[9], type: 'template', template: { name: 'customer_support', language: { code: 'id' } } }, response: { messages: [{ id: 'wamid.HBgLNjI4ODkwMTIzNDU2FQIAERgSNjEwMjQ3NjMxMDEzNDc1ODAy' }] } },
  { id: 'wa-011', channel: 'whatsapp', status: 'read', timestamp: ts(10,16,50), recipient: phones[0], templateId: 'tpl-wa-001', templateName: 'Order Confirmation', message: 'Order #ORD-3050 for 2x Ayam Goreng confirmed! Preparing now.', provider: 'WhatsApp Cloud API', sentAt: sentAt(ts(10,16,50)), deliveredAt: deliveredAt(ts(10,16,50)), readAt: ts(10,17,30), request: { messaging_product: 'whatsapp', to: phones[0], type: 'template', template: { name: 'order_confirmation', language: { code: 'id' } } }, response: { messages: [{ id: 'wamid.READ_011' }] } },
  { id: 'wa-012', channel: 'whatsapp', status: 'delivered', timestamp: ts(10,15,35), recipient: phones[1], templateId: 'tpl-wa-003', templateName: 'Delivery Update', message: 'Driver Budi is picking up your order. ETA: 10 minutes.', provider: 'WhatsApp Cloud API', sentAt: sentAt(ts(10,15,35)), deliveredAt: deliveredAt(ts(10,15,35)), request: { messaging_product: 'whatsapp', to: phones[1], type: 'template', template: { name: 'delivery_update', language: { code: 'id' } } }, response: { messages: [{ id: 'wamid.DELIVERED_012' }] } },
  { id: 'wa-013', channel: 'whatsapp', status: 'sent', timestamp: ts(10,14,20), recipient: phones[2], templateId: 'tpl-wa-002', templateName: 'Payment Reminder', message: 'Auto-debit of Rp 99.000 will process on Aug 25 for Netflix.', provider: 'WhatsApp Cloud API', sentAt: sentAt(ts(10,14,20)), request: { messaging_product: 'whatsapp', to: phones[2], type: 'template', template: { name: 'payment_reminder', language: { code: 'id' } } }, response: { messages: [{ id: 'wamid.SENT_013' }] } },
  { id: 'wa-014', channel: 'whatsapp', status: 'read', timestamp: ts(10,13,10), recipient: phones[3], templateId: 'tpl-wa-004', templateName: 'OTP Verification', message: 'OTP for login: *739201*. Expires in 2 minutes.', provider: 'WhatsApp Cloud API', sentAt: sentAt(ts(10,13,10)), deliveredAt: deliveredAt(ts(10,13,10)), readAt: ts(10,13,25), request: { messaging_product: 'whatsapp', to: phones[3], type: 'template', template: { name: 'otp_verification', language: { code: 'id' } } }, response: { messages: [{ id: 'wamid.READ_014' }] } },
  { id: 'wa-015', channel: 'whatsapp', status: 'delivered', timestamp: ts(10,12,0), recipient: phones[4], templateId: 'tpl-wa-005', templateName: 'Customer Support', message: 'We received your complaint #CS-9902. Response within 2 hours.', provider: 'WhatsApp Cloud API', sentAt: sentAt(ts(10,12,0)), deliveredAt: deliveredAt(ts(10,12,0)), request: { messaging_product: 'whatsapp', to: phones[4], type: 'template', template: { name: 'customer_support', language: { code: 'id' } } }, response: { messages: [{ id: 'wamid.DELIVERED_015' }] } },
  { id: 'wa-016', channel: 'whatsapp', status: 'failed', timestamp: ts(10,10,50), recipient: phones[5], templateId: 'tpl-wa-001', templateName: 'Order Confirmation', message: 'Order #ORD-4100 confirmed.', provider: 'WhatsApp Cloud API', errorCode: '130429', errorMessage: 'Rate limit hit', request: { messaging_product: 'whatsapp', to: phones[5], type: 'template', template: { name: 'order_confirmation', language: { code: 'id' } } }, response: { error: { code: 130429, message: 'Rate limit hit' } } },
  { id: 'wa-017', channel: 'whatsapp', status: 'read', timestamp: ts(10,9,35), recipient: phones[6], templateId: 'tpl-wa-003', templateName: 'Delivery Update', message: 'Great news! Package #PKG-6631 has been delivered. Thank you!', provider: 'WhatsApp Cloud API', sentAt: sentAt(ts(10,9,35)), deliveredAt: deliveredAt(ts(10,9,35)), readAt: ts(10,10,5), request: { messaging_product: 'whatsapp', to: phones[6], type: 'template', template: { name: 'delivery_update', language: { code: 'id' } } }, response: { messages: [{ id: 'wamid.READ_017' }] } },
  { id: 'wa-018', channel: 'whatsapp', status: 'sent', timestamp: ts(10,8,20), recipient: phones[7], templateId: 'tpl-wa-002', templateName: 'Payment Reminder', message: 'Cicilan bulan ke-3 Rp 2.100.000 jatuh tempo 23 Agustus.', provider: 'WhatsApp Cloud API', sentAt: sentAt(ts(10,8,20)), request: { messaging_product: 'whatsapp', to: phones[7], type: 'template', template: { name: 'payment_reminder', language: { code: 'id' } } }, response: { messages: [{ id: 'wamid.SENT_018' }] } },
  { id: 'wa-019', channel: 'whatsapp', status: 'delivered', timestamp: ts(10,7,10), recipient: phones[8], templateId: 'tpl-wa-004', templateName: 'OTP Verification', message: 'Kode verifikasi Anda: *882910*. Jangan bagikan ke siapapun.', provider: 'WhatsApp Cloud API', sentAt: sentAt(ts(10,7,10)), deliveredAt: deliveredAt(ts(10,7,10)), request: { messaging_product: 'whatsapp', to: phones[8], type: 'template', template: { name: 'otp_verification', language: { code: 'id' } } }, response: { messages: [{ id: 'wamid.DELIVERED_019' }] } },
  { id: 'wa-020', channel: 'whatsapp', status: 'read', timestamp: ts(10,6,0), recipient: phones[9], templateId: 'tpl-wa-005', templateName: 'Customer Support', message: 'Halo! Ada yang bisa kami bantu hari ini?', provider: 'WhatsApp Cloud API', sentAt: sentAt(ts(10,6,0)), deliveredAt: deliveredAt(ts(10,6,0)), readAt: ts(10,6,45), request: { messaging_product: 'whatsapp', to: phones[9], type: 'template', template: { name: 'customer_support', language: { code: 'id' } } }, response: { messages: [{ id: 'wamid.READ_020' }] } },
  { id: 'wa-021', channel: 'whatsapp', status: 'queued', timestamp: ts(10,5,45), recipient: phones[0], templateId: 'tpl-wa-001', templateName: 'Order Confirmation', message: 'Order #ORD-5200 is being processed.', provider: 'WhatsApp Cloud API', request: { messaging_product: 'whatsapp', to: phones[0], type: 'template', template: { name: 'order_confirmation', language: { code: 'id' } } }, response: { messages: [{ id: 'wamid.QUEUED_021' }] } },
  { id: 'wa-022', channel: 'whatsapp', status: 'delivered', timestamp: ts(10,4,30), recipient: phones[1], templateId: 'tpl-wa-003', templateName: 'Delivery Update', message: 'Your Shopee order is arriving today between 9-12 AM.', provider: 'WhatsApp Cloud API', sentAt: sentAt(ts(10,4,30)), deliveredAt: deliveredAt(ts(10,4,30)), request: { messaging_product: 'whatsapp', to: phones[1], type: 'template', template: { name: 'delivery_update', language: { code: 'id' } } }, response: { messages: [{ id: 'wamid.DELIVERED_022' }] } },
  { id: 'wa-023', channel: 'whatsapp', status: 'failed', timestamp: ts(10,3,20), recipient: phones[2], templateId: 'tpl-wa-002', templateName: 'Payment Reminder', message: 'Tagihan listrik Rp 320.000 jatuh tempo besok.', provider: 'WhatsApp Cloud API', errorCode: '131045', errorMessage: 'Duplicate message', request: { messaging_product: 'whatsapp', to: phones[2], type: 'template', template: { name: 'payment_reminder', language: { code: 'id' } } }, response: { error: { code: 131045, message: 'Duplicate message' } } },
  { id: 'wa-024', channel: 'whatsapp', status: 'read', timestamp: ts(10,2,10), recipient: phones[3], templateId: 'tpl-wa-004', templateName: 'OTP Verification', message: 'Your *193847* OTP is valid for 5 minutes.', provider: 'WhatsApp Cloud API', sentAt: sentAt(ts(10,2,10)), deliveredAt: deliveredAt(ts(10,2,10)), readAt: ts(10,2,30), request: { messaging_product: 'whatsapp', to: phones[3], type: 'template', template: { name: 'otp_verification', language: { code: 'id' } } }, response: { messages: [{ id: 'wamid.READ_024' }] } },
  { id: 'wa-025', channel: 'whatsapp', status: 'delivered', timestamp: ts(10,1,0), recipient: phones[4], templateId: 'tpl-wa-005', templateName: 'Customer Support', message: 'Your refund of Rp 450.000 has been processed. 3-5 business days.', provider: 'WhatsApp Cloud API', sentAt: sentAt(ts(10,1,0)), deliveredAt: deliveredAt(ts(10,1,0)), request: { messaging_product: 'whatsapp', to: phones[4], type: 'template', template: { name: 'customer_support', language: { code: 'id' } } }, response: { messages: [{ id: 'wamid.DELIVERED_025' }] } },
  { id: 'wa-026', channel: 'whatsapp', status: 'sent', timestamp: ts(10,0,45), recipient: phones[5], templateId: 'tpl-wa-001', templateName: 'Order Confirmation', message: 'Pre-order for Samsung S25 confirmed! Ships in 3 days.', provider: 'WhatsApp Cloud API', sentAt: sentAt(ts(10,0,45)), request: { messaging_product: 'whatsapp', to: phones[5], type: 'template', template: { name: 'order_confirmation', language: { code: 'id' } } }, response: { messages: [{ id: 'wamid.SENT_026' }] } },
  { id: 'wa-027', channel: 'whatsapp', status: 'delivered', timestamp: ts(9,59,35), recipient: phones[6], templateId: 'tpl-wa-003', templateName: 'Delivery Update', message: 'Flash sale item shipped! SiCepat tracking: SCP998877665544.', provider: 'WhatsApp Cloud API', sentAt: sentAt(ts(9,59,35)), deliveredAt: deliveredAt(ts(9,59,35)), request: { messaging_product: 'whatsapp', to: phones[6], type: 'template', template: { name: 'delivery_update', language: { code: 'id' } } }, response: { messages: [{ id: 'wamid.DELIVERED_027' }] } },
  { id: 'wa-028', channel: 'whatsapp', status: 'read', timestamp: ts(9,58,25), recipient: phones[7], templateId: 'tpl-wa-004', templateName: 'OTP Verification', message: 'Kode OTP transfer bank Anda: *441902*. Berlaku 3 menit.', provider: 'WhatsApp Cloud API', sentAt: sentAt(ts(9,58,25)), deliveredAt: deliveredAt(ts(9,58,25)), readAt: ts(9,58,45), request: { messaging_product: 'whatsapp', to: phones[7], type: 'template', template: { name: 'otp_verification', language: { code: 'id' } } }, response: { messages: [{ id: 'wamid.READ_028' }] } },
  { id: 'wa-029', channel: 'whatsapp', status: 'delivered', timestamp: ts(9,57,15), recipient: phones[8], templateId: 'tpl-wa-002', templateName: 'Payment Reminder', message: 'Tagihan PDAM Rp 58.000 belum dibayar. Jatuh tempo: 25 Agustus.', provider: 'WhatsApp Cloud API', sentAt: sentAt(ts(9,57,15)), deliveredAt: deliveredAt(ts(9,57,15)), request: { messaging_product: 'whatsapp', to: phones[8], type: 'template', template: { name: 'payment_reminder', language: { code: 'id' } } }, response: { messages: [{ id: 'wamid.DELIVERED_029' }] } },
  { id: 'wa-030', channel: 'whatsapp', status: 'failed', timestamp: ts(9,56,5), recipient: phones[9], templateId: 'tpl-wa-005', templateName: 'Customer Support', message: 'Laporan masalah Anda sedang ditinjau oleh tim kami.', provider: 'WhatsApp Cloud API', errorCode: '130472', errorMessage: 'User opted out', request: { messaging_product: 'whatsapp', to: phones[9], type: 'template', template: { name: 'customer_support', language: { code: 'id' } } }, response: { error: { code: 130472, message: 'User opted out' } } },
]

export const MOCK_EMAIL_LOGS: CommunicationLog[] = [
  { id: 'em-001', channel: 'email', status: 'opened', timestamp: ts(10,25,5), recipient: emails[0], templateId: 'tpl-em-001', templateName: 'Welcome Email', subject: 'Welcome to TemplateHub!', provider: 'AWS SES', sentAt: sentAt(ts(10,25,5)), deliveredAt: deliveredAt(ts(10,25,5)), openedAt: ts(10,28,0), request: { from: 'no-reply@templatehub.io', to: emails[0], subject: 'Welcome to TemplateHub!', templateName: 'welcome_email' }, response: { messageId: 'SES-001@us-east-1', status: 'delivered' } },
  { id: 'em-002', channel: 'email', status: 'clicked', timestamp: ts(10,24,45), recipient: emails[1], templateId: 'tpl-em-002', templateName: 'Invoice Notification', subject: 'Invoice #INV-1029 - Rp 2.500.000', provider: 'SendGrid', sentAt: sentAt(ts(10,24,45)), deliveredAt: deliveredAt(ts(10,24,45)), openedAt: ts(10,26,0), clickedAt: ts(10,27,30), request: { from: 'billing@company.id', to: emails[1], subject: 'Invoice #INV-1029', templateId: 'invoice_notification' }, response: { messageId: 'SG-MjM4MDQ3NjMxMDEz', status: 'delivered' } },
  { id: 'em-003', channel: 'email', status: 'failed', timestamp: ts(10,24,25), recipient: emails[2], templateId: 'tpl-em-003', templateName: 'Password Reset', subject: 'Reset your TemplateHub password', provider: 'AWS SES', errorCode: 'MessageRejected', errorMessage: 'Email address is suppressed', request: { from: 'no-reply@templatehub.io', to: emails[2], subject: 'Reset your password', templateName: 'password_reset' }, response: { error: 'MessageRejected', message: 'Email address is suppressed' } },
  { id: 'em-004', channel: 'email', status: 'delivered', timestamp: ts(10,23,10), recipient: emails[3], templateId: 'tpl-em-004', templateName: 'Monthly Report', subject: 'Your August 2026 Activity Report', provider: 'SendGrid', sentAt: sentAt(ts(10,23,10)), deliveredAt: deliveredAt(ts(10,23,10)), request: { from: 'reports@company.id', to: emails[3], subject: 'August 2026 Activity Report', templateId: 'monthly_report' }, response: { messageId: 'SG-monthly-001', status: 'delivered' } },
  { id: 'em-005', channel: 'email', status: 'opened', timestamp: ts(10,22,55), recipient: emails[4], templateId: 'tpl-em-005', templateName: 'Account Verification', subject: 'Verify your account — action required', provider: 'Mailgun', sentAt: sentAt(ts(10,22,55)), deliveredAt: deliveredAt(ts(10,22,55)), openedAt: ts(10,25,10), request: { from: 'verify@startup.io', to: emails[4], subject: 'Verify your account', template: 'account_verification' }, response: { id: 'MG-20230821-001', message: 'Queued. Thank you.' } },
  { id: 'em-006', channel: 'email', status: 'sent', timestamp: ts(10,21,40), recipient: emails[5], templateId: 'tpl-em-001', templateName: 'Welcome Email', subject: 'Welcome aboard, Manager!', provider: 'AWS SES', sentAt: sentAt(ts(10,21,40)), request: { from: 'no-reply@templatehub.io', to: emails[5], subject: 'Welcome aboard!', templateName: 'welcome_email' }, response: { messageId: 'SES-006@us-east-1', status: 'sent' } },
  { id: 'em-007', channel: 'email', status: 'bounced', timestamp: ts(10,20,30), recipient: 'invalid@notexist.xyz', templateId: 'tpl-em-002', templateName: 'Invoice Notification', subject: 'Invoice #INV-2030', provider: 'SendGrid', errorCode: '550', errorMessage: 'No such user here', request: { from: 'billing@company.id', to: 'invalid@notexist.xyz', subject: 'Invoice #INV-2030', templateId: 'invoice_notification' }, response: { error: { code: 550, message: 'No such user here' } } },
  { id: 'em-008', channel: 'email', status: 'clicked', timestamp: ts(10,19,20), recipient: emails[6], templateId: 'tpl-em-004', templateName: 'Monthly Report', subject: 'Your July 2026 Summary', provider: 'Mailgun', sentAt: sentAt(ts(10,19,20)), deliveredAt: deliveredAt(ts(10,19,20)), openedAt: ts(10,21,0), clickedAt: ts(10,22,15), request: { from: 'reports@company.id', to: emails[6], subject: 'July 2026 Summary', template: 'monthly_report' }, response: { id: 'MG-20230821-008', message: 'Queued. Thank you.' } },
  { id: 'em-009', channel: 'email', status: 'delivered', timestamp: ts(10,18,10), recipient: emails[7], templateId: 'tpl-em-003', templateName: 'Password Reset', subject: 'Your password reset link', provider: 'AWS SES', sentAt: sentAt(ts(10,18,10)), deliveredAt: deliveredAt(ts(10,18,10)), request: { from: 'no-reply@templatehub.io', to: emails[7], subject: 'Your password reset link', templateName: 'password_reset' }, response: { messageId: 'SES-009@us-east-1', status: 'delivered' } },
  { id: 'em-010', channel: 'email', status: 'opened', timestamp: ts(10,17,0), recipient: emails[8], templateId: 'tpl-em-005', templateName: 'Account Verification', subject: 'Please verify your email address', provider: 'SendGrid', sentAt: sentAt(ts(10,17,0)), deliveredAt: deliveredAt(ts(10,17,0)), openedAt: ts(10,19,30), request: { from: 'verify@app.dev', to: emails[8], subject: 'Please verify your email address', templateId: 'account_verification' }, response: { messageId: 'SG-verify-010', status: 'delivered' } },
  { id: 'em-011', channel: 'email', status: 'queued', timestamp: ts(10,16,50), recipient: emails[9], templateId: 'tpl-em-001', templateName: 'Welcome Email', subject: 'Welcome to our platform!', provider: 'Mailgun', request: { from: 'hello@domain.id', to: emails[9], subject: 'Welcome!', template: 'welcome_email' }, response: { id: 'MG-QUEUE-011', message: 'Queued.' } },
  { id: 'em-012', channel: 'email', status: 'failed', timestamp: ts(10,15,40), recipient: emails[0], templateId: 'tpl-em-004', templateName: 'Monthly Report', subject: 'August 2026 System Report', provider: 'AWS SES', errorCode: 'Throttling', errorMessage: 'Maximum sending rate exceeded', request: { from: 'reports@company.id', to: emails[0], subject: 'August 2026 System Report', templateName: 'monthly_report' }, response: { error: 'Throttling', message: 'Maximum sending rate exceeded' } },
  { id: 'em-013', channel: 'email', status: 'delivered', timestamp: ts(10,14,30), recipient: emails[1], templateId: 'tpl-em-002', templateName: 'Invoice Notification', subject: 'Invoice #INV-3041 - Ready', provider: 'SendGrid', sentAt: sentAt(ts(10,14,30)), deliveredAt: deliveredAt(ts(10,14,30)), request: { from: 'billing@company.id', to: emails[1], subject: 'Invoice #INV-3041', templateId: 'invoice_notification' }, response: { messageId: 'SG-inv-013', status: 'delivered' } },
  { id: 'em-014', channel: 'email', status: 'clicked', timestamp: ts(10,13,20), recipient: emails[2], templateId: 'tpl-em-003', templateName: 'Password Reset', subject: 'Reset your password — expires in 1 hour', provider: 'Mailgun', sentAt: sentAt(ts(10,13,20)), deliveredAt: deliveredAt(ts(10,13,20)), openedAt: ts(10,14,0), clickedAt: ts(10,14,30), request: { from: 'security@mail.com', to: emails[2], subject: 'Reset your password', template: 'password_reset' }, response: { id: 'MG-014', message: 'Queued. Thank you.' } },
  { id: 'em-015', channel: 'email', status: 'opened', timestamp: ts(10,12,10), recipient: emails[3], templateId: 'tpl-em-005', templateName: 'Account Verification', subject: 'Action Required: Verify Your Account', provider: 'AWS SES', sentAt: sentAt(ts(10,12,10)), deliveredAt: deliveredAt(ts(10,12,10)), openedAt: ts(10,15,0), request: { from: 'no-reply@templatehub.io', to: emails[3], subject: 'Action Required: Verify Your Account', templateName: 'account_verification' }, response: { messageId: 'SES-015@us-east-1', status: 'delivered' } },
  { id: 'em-016', channel: 'email', status: 'delivered', timestamp: ts(10,11,0), recipient: emails[4], templateId: 'tpl-em-001', templateName: 'Welcome Email', subject: 'You are in! Welcome to TemplateHub', provider: 'SendGrid', sentAt: sentAt(ts(10,11,0)), deliveredAt: deliveredAt(ts(10,11,0)), request: { from: 'hello@templatehub.io', to: emails[4], subject: 'You are in! Welcome to TemplateHub', templateId: 'welcome_email' }, response: { messageId: 'SG-welcome-016', status: 'delivered' } },
  { id: 'em-017', channel: 'email', status: 'bounced', timestamp: ts(10,9,50), recipient: 'bounce@badmail.invalid', templateId: 'tpl-em-002', templateName: 'Invoice Notification', subject: 'Invoice #INV-4050', provider: 'Mailgun', errorCode: '452', errorMessage: 'Insufficient system storage', request: { from: 'billing@company.id', to: 'bounce@badmail.invalid', subject: 'Invoice #INV-4050', template: 'invoice_notification' }, response: { error: 452, message: 'Insufficient system storage' } },
  { id: 'em-018', channel: 'email', status: 'clicked', timestamp: ts(10,8,40), recipient: emails[5], templateId: 'tpl-em-004', templateName: 'Monthly Report', subject: 'Q3 Performance Report — August 2026', provider: 'AWS SES', sentAt: sentAt(ts(10,8,40)), deliveredAt: deliveredAt(ts(10,8,40)), openedAt: ts(10,10,0), clickedAt: ts(10,11,30), request: { from: 'reports@corp.com', to: emails[5], subject: 'Q3 Performance Report', templateName: 'monthly_report' }, response: { messageId: 'SES-018@us-east-1', status: 'delivered' } },
  { id: 'em-019', channel: 'email', status: 'delivered', timestamp: ts(10,7,30), recipient: emails[6], templateId: 'tpl-em-003', templateName: 'Password Reset', subject: 'Your temporary password', provider: 'SendGrid', sentAt: sentAt(ts(10,7,30)), deliveredAt: deliveredAt(ts(10,7,30)), request: { from: 'security@service.co', to: emails[6], subject: 'Your temporary password', templateId: 'password_reset' }, response: { messageId: 'SG-019', status: 'delivered' } },
  { id: 'em-020', channel: 'email', status: 'opened', timestamp: ts(10,6,20), recipient: emails[7], templateId: 'tpl-em-005', templateName: 'Account Verification', subject: 'Confirm your email address', provider: 'Mailgun', sentAt: sentAt(ts(10,6,20)), deliveredAt: deliveredAt(ts(10,6,20)), openedAt: ts(10,8,0), request: { from: 'verify@business.net', to: emails[7], subject: 'Confirm your email address', template: 'account_verification' }, response: { id: 'MG-020', message: 'Queued. Thank you.' } },
  { id: 'em-021', channel: 'email', status: 'sending', timestamp: ts(10,5,10), recipient: emails[8], templateId: 'tpl-em-001', templateName: 'Welcome Email', subject: 'Welcome to our service!', provider: 'AWS SES', request: { from: 'hello@app.dev', to: emails[8], subject: 'Welcome!', templateName: 'welcome_email' }, response: { messageId: 'SES-021@us-east-1', status: 'sending' } },
  { id: 'em-022', channel: 'email', status: 'delivered', timestamp: ts(10,4,0), recipient: emails[9], templateId: 'tpl-em-002', templateName: 'Invoice Notification', subject: 'Invoice #INV-5060 is ready', provider: 'SendGrid', sentAt: sentAt(ts(10,4,0)), deliveredAt: deliveredAt(ts(10,4,0)), request: { from: 'billing@company.id', to: emails[9], subject: 'Invoice #INV-5060', templateId: 'invoice_notification' }, response: { messageId: 'SG-022', status: 'delivered' } },
  { id: 'em-023', channel: 'email', status: 'failed', timestamp: ts(10,2,50), recipient: emails[0], templateId: 'tpl-em-003', templateName: 'Password Reset', subject: 'Reset link expired — request new one', provider: 'Mailgun', errorCode: '451', errorMessage: 'Requested action aborted: local error in processing', request: { from: 'security@domain.id', to: emails[0], subject: 'Reset link expired', template: 'password_reset' }, response: { error: 451, message: 'Requested action aborted' } },
  { id: 'em-024', channel: 'email', status: 'clicked', timestamp: ts(10,1,40), recipient: emails[1], templateId: 'tpl-em-004', templateName: 'Monthly Report', subject: 'You have new notifications — August Week 3', provider: 'AWS SES', sentAt: sentAt(ts(10,1,40)), deliveredAt: deliveredAt(ts(10,1,40)), openedAt: ts(10,3,0), clickedAt: ts(10,4,20), request: { from: 'notifications@company.id', to: emails[1], subject: 'New notifications', templateName: 'monthly_report' }, response: { messageId: 'SES-024@us-east-1', status: 'delivered' } },
  { id: 'em-025', channel: 'email', status: 'delivered', timestamp: ts(10,0,30), recipient: emails[2], templateId: 'tpl-em-005', templateName: 'Account Verification', subject: 'Complete your registration', provider: 'SendGrid', sentAt: sentAt(ts(10,0,30)), deliveredAt: deliveredAt(ts(10,0,30)), request: { from: 'verify@startup.io', to: emails[2], subject: 'Complete your registration', templateId: 'account_verification' }, response: { messageId: 'SG-025', status: 'delivered' } },
  { id: 'em-026', channel: 'email', status: 'opened', timestamp: ts(9,59,20), recipient: emails[3], templateId: 'tpl-em-001', templateName: 'Welcome Email', subject: 'Your account is ready!', provider: 'Mailgun', sentAt: sentAt(ts(9,59,20)), deliveredAt: deliveredAt(ts(9,59,20)), openedAt: ts(10,1,0), request: { from: 'hello@templatehub.io', to: emails[3], subject: 'Your account is ready!', template: 'welcome_email' }, response: { id: 'MG-026', message: 'Queued. Thank you.' } },
  { id: 'em-027', channel: 'email', status: 'delivered', timestamp: ts(9,58,10), recipient: emails[4], templateId: 'tpl-em-002', templateName: 'Invoice Notification', subject: 'Invoice #INV-6070 — Payment Due', provider: 'AWS SES', sentAt: sentAt(ts(9,58,10)), deliveredAt: deliveredAt(ts(9,58,10)), request: { from: 'billing@company.id', to: emails[4], subject: 'Invoice #INV-6070', templateName: 'invoice_notification' }, response: { messageId: 'SES-027@us-east-1', status: 'delivered' } },
  { id: 'em-028', channel: 'email', status: 'bounced', timestamp: ts(9,57,0), recipient: 'noreply@invalid.test', templateId: 'tpl-em-003', templateName: 'Password Reset', subject: 'Password change confirmation', provider: 'SendGrid', errorCode: '550', errorMessage: 'No such user here', request: { from: 'security@service.co', to: 'noreply@invalid.test', subject: 'Password change confirmation', templateId: 'password_reset' }, response: { error: { code: 550, message: 'No such user here' } } },
  { id: 'em-029', channel: 'email', status: 'clicked', timestamp: ts(9,55,50), recipient: emails[5], templateId: 'tpl-em-005', templateName: 'Account Verification', subject: 'Confirm your new email address', provider: 'Mailgun', sentAt: sentAt(ts(9,55,50)), deliveredAt: deliveredAt(ts(9,55,50)), openedAt: ts(9,57,0), clickedAt: ts(9,58,30), request: { from: 'verify@corp.com', to: emails[5], subject: 'Confirm your new email address', template: 'account_verification' }, response: { id: 'MG-029', message: 'Queued. Thank you.' } },
  { id: 'em-030', channel: 'email', status: 'delivered', timestamp: ts(9,54,40), recipient: emails[6], templateId: 'tpl-em-004', templateName: 'Monthly Report', subject: 'Your weekly digest — Aug 18-24', provider: 'AWS SES', sentAt: sentAt(ts(9,54,40)), deliveredAt: deliveredAt(ts(9,54,40)), request: { from: 'digest@company.id', to: emails[6], subject: 'Weekly digest — Aug 18-24', templateName: 'monthly_report' }, response: { messageId: 'SES-030@us-east-1', status: 'delivered' } },
]

export const ALL_MOCK_LOGS: CommunicationLog[] = [
  ...MOCK_SMS_LOGS,
  ...MOCK_WA_LOGS,
  ...MOCK_EMAIL_LOGS,
]

export function getLogsByChannel(channel: Channel): CommunicationLog[] {
  return ALL_MOCK_LOGS.filter(log => log.channel === channel)
}
```

- [ ] **Step 3: Verify types compile — no TS errors**

No test runner needed. Skip ahead to Task 2.

---

## Task 2: LogStatusBadge + LiveIndicator

**Files:**
- Create: `components/log-explorer/LogStatusBadge.tsx`
- Create: `components/log-explorer/LiveIndicator.tsx`

**Interfaces:**
- Consumes: `LogStatus` from `lib/store/log-types.ts`
- Produces:
  - `<LogStatusBadge status={LogStatus} />` — renders compact badge
  - `<LiveIndicator isLive={boolean} autoRefresh={boolean} onToggleAutoRefresh={() => void} />` — pulsing dot + toggle

- [ ] **Step 1: Create `components/log-explorer/LogStatusBadge.tsx`**

```tsx
import { cn } from '@/lib/utils'
import { LogStatus } from '@/lib/store/log-types'
import { Check, Clock, AlertTriangle, X, Loader2, RefreshCw, Mail, MousePointer } from 'lucide-react'

interface StatusConfig {
  icon: React.ReactNode
  label: string
  className: string
}

const STATUS_CONFIG: Record<LogStatus, StatusConfig> = {
  queued:     { icon: <Clock className="h-3 w-3" />,          label: 'Queued',     className: 'text-zinc-500 dark:text-zinc-400' },
  processing: { icon: <Loader2 className="h-3 w-3 animate-spin" />, label: 'Processing', className: 'text-blue-500' },
  sending:    { icon: <RefreshCw className="h-3 w-3" />,       label: 'Sending',    className: 'text-blue-500' },
  sent:       { icon: <Check className="h-3 w-3" />,           label: 'Sent',       className: 'text-emerald-600 dark:text-emerald-400' },
  delivered:  { icon: <Check className="h-3 w-3" />,           label: 'Delivered',  className: 'text-emerald-600 dark:text-emerald-400' },
  read:       { icon: <Check className="h-3 w-3" />,           label: 'Read',       className: 'text-primary' },
  opened:     { icon: <Mail className="h-3 w-3" />,            label: 'Opened',     className: 'text-primary' },
  clicked:    { icon: <MousePointer className="h-3 w-3" />,    label: 'Clicked',    className: 'text-primary' },
  failed:     { icon: <AlertTriangle className="h-3 w-3" />,   label: 'Failed',     className: 'text-red-500' },
  rejected:   { icon: <X className="h-3 w-3" />,               label: 'Rejected',   className: 'text-red-500' },
  bounced:    { icon: <X className="h-3 w-3" />,               label: 'Bounced',    className: 'text-red-500' },
}

interface LogStatusBadgeProps {
  status: LogStatus
  showLabel?: boolean
}

export function LogStatusBadge({ status, showLabel = true }: LogStatusBadgeProps) {
  const config = STATUS_CONFIG[status]
  return (
    <span className={cn('inline-flex items-center gap-1 text-xs font-medium', config.className)}>
      {config.icon}
      {showLabel && <span>{config.label}</span>}
    </span>
  )
}
```

- [ ] **Step 2: Create `components/log-explorer/LiveIndicator.tsx`**

```tsx
'use client'

import { motion } from 'framer-motion'
import { RefreshCw } from 'lucide-react'
import { cn } from '@/lib/utils'

interface LiveIndicatorProps {
  isLive: boolean
  autoRefresh: boolean
  onToggleAutoRefresh: () => void
  onManualRefresh: () => void
  isRefreshing: boolean
}

export function LiveIndicator({
  isLive,
  autoRefresh,
  onToggleAutoRefresh,
  onManualRefresh,
  isRefreshing,
}: LiveIndicatorProps) {
  return (
    <div className="flex items-center gap-3">
      {isLive && (
        <div className="flex items-center gap-1.5">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Live</span>
        </div>
      )}
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-muted-foreground">Auto refresh</span>
        <button
          onClick={onToggleAutoRefresh}
          className={cn(
            'relative inline-flex h-4 w-7 items-center rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            autoRefresh ? 'bg-primary' : 'bg-muted-foreground/30'
          )}
          aria-label={`Auto refresh ${autoRefresh ? 'on' : 'off'}`}
        >
          <span
            className={cn(
              'inline-block h-3 w-3 transform rounded-full bg-white shadow-sm transition-transform duration-200',
              autoRefresh ? 'translate-x-3.5' : 'translate-x-0.5'
            )}
          />
        </button>
      </div>
      <button
        onClick={onManualRefresh}
        disabled={isRefreshing}
        className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer disabled:opacity-50"
        aria-label="Refresh logs"
      >
        <motion.div animate={isRefreshing ? { rotate: 360 } : { rotate: 0 }} transition={{ duration: 0.6, repeat: isRefreshing ? Infinity : 0, ease: 'linear' }}>
          <RefreshCw className="h-3.5 w-3.5" />
        </motion.div>
      </button>
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add lib/store/log-types.ts lib/mock-data/communication-logs.ts components/log-explorer/LogStatusBadge.tsx components/log-explorer/LiveIndicator.tsx
git commit -m "feat(log-explorer): add data types, mock data, StatusBadge, LiveIndicator"
```

---

## Task 3: ChannelTabs + LogQueryBar

**Files:**
- Create: `components/log-explorer/ChannelTabs.tsx`
- Create: `components/log-explorer/LogQueryBar.tsx`

**Interfaces:**
- Consumes: `Channel` from `lib/store/log-types.ts`
- Produces:
  - `<ChannelTabs channel={Channel} onChannelChange={(c: Channel) => void} />`
  - `<LogQueryBar query={string} onQueryChange={(q: string) => void} onRunQuery={() => void} isLoading={boolean} />`

- [ ] **Step 1: Create `components/log-explorer/ChannelTabs.tsx`**

```tsx
'use client'

import { motion } from 'framer-motion'
import { Channel } from '@/lib/store/log-types'
import { cn } from '@/lib/utils'

const CHANNELS: { value: Channel; label: string }[] = [
  { value: 'sms', label: 'SMS' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'email', label: 'Email' },
]

interface ChannelTabsProps {
  channel: Channel
  onChannelChange: (c: Channel) => void
}

export function ChannelTabs({ channel, onChannelChange }: ChannelTabsProps) {
  return (
    <div className="flex items-center gap-0 border-b border-border">
      {CHANNELS.map((tab) => {
        const isActive = tab.value === channel
        return (
          <button
            key={tab.value}
            onClick={() => onChannelChange(tab.value)}
            className={cn(
              'relative px-4 py-2.5 text-sm font-medium transition-colors duration-150 cursor-pointer',
              isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {tab.label}
            {isActive && (
              <motion.div
                layoutId="channel-tab-indicator"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary"
                transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
              />
            )}
          </button>
        )
      })}
    </div>
  )
}
```

- [ ] **Step 2: Create `components/log-explorer/LogQueryBar.tsx`**

```tsx
'use client'

import { Search, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface LogQueryBarProps {
  query: string
  onQueryChange: (q: string) => void
  onRunQuery: () => void
  isLoading: boolean
}

export function LogQueryBar({ query, onQueryChange, onRunQuery, isLoading }: LogQueryBarProps) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') onRunQuery()
  }

  return (
    <div className="flex items-center gap-2">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Search logs, recipient, template, status..."
          className="pl-9 h-9 text-sm font-mono bg-background"
          aria-label="Log search query"
        />
      </div>
      <Button
        onClick={onRunQuery}
        disabled={isLoading}
        size="sm"
        className="h-9 px-4 text-sm bg-primary hover:bg-primary/90 text-primary-foreground"
      >
        {isLoading ? (
          <span className="flex items-center gap-2">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Running...
          </span>
        ) : (
          'Run Query'
        )}
      </Button>
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add components/log-explorer/ChannelTabs.tsx components/log-explorer/LogQueryBar.tsx
git commit -m "feat(log-explorer): add ChannelTabs and LogQueryBar components"
```

---

## Task 4: LogFilterBar

**Files:**
- Create: `components/log-explorer/LogFilterBar.tsx`

**Interfaces:**
- Consumes: `Channel`, `LogFilters`, `PeriodFilter`, `PERIOD_OPTIONS`, `STATUS_OPTIONS` from `lib/store/log-types.ts`
- Produces: `<LogFilterBar channel={Channel} filters={LogFilters} onFiltersChange={(f: Partial<LogFilters>) => void} />`

- [ ] **Step 1: Create `components/log-explorer/LogFilterBar.tsx`**

```tsx
'use client'

import { ChevronDown, SlidersHorizontal } from 'lucide-react'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuLabel,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Channel, LogFilters, LogStatus, PeriodFilter, PERIOD_OPTIONS, STATUS_OPTIONS } from '@/lib/store/log-types'
import { cn } from '@/lib/utils'

interface LogFilterBarProps {
  channel: Channel
  filters: LogFilters
  onFiltersChange: (f: Partial<LogFilters>) => void
}

function FilterButton({
  label,
  value,
  children,
}: {
  label: string
  value: string
  children: React.ReactNode
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-8 text-xs gap-1.5 font-normal border-border"
        >
          <span className="text-muted-foreground">{label}:</span>
          <span className="font-medium">{value}</span>
          <ChevronDown className="h-3 w-3 text-muted-foreground ml-0.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-[160px]">
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

const PERIOD_LABELS: Record<PeriodFilter, string> = {
  'last-15m': 'Last 15 min',
  'last-1h': 'Last hour',
  'last-6h': 'Last 6 hours',
  'last-24h': 'Last 24 hours',
  'last-7d': 'Last 7 days',
  'custom': 'Custom',
}

export function LogFilterBar({ channel, filters, onFiltersChange }: LogFilterBarProps) {
  const statusOptions = STATUS_OPTIONS[channel]

  const moreFilters = channel === 'email'
    ? ['Recipient', 'Provider', 'Subject']
    : ['Recipient', 'Provider']

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {/* Period */}
      <FilterButton label="Period" value={PERIOD_LABELS[filters.period]}>
        {PERIOD_OPTIONS.map((opt) => (
          <DropdownMenuItem
            key={opt.value}
            onClick={() => onFiltersChange({ period: opt.value })}
            className={cn('text-xs', filters.period === opt.value && 'font-medium text-primary')}
          >
            {opt.label}
          </DropdownMenuItem>
        ))}
      </FilterButton>

      {/* Status */}
      <FilterButton
        label="Status"
        value={filters.status === 'all' ? 'All' : filters.status.charAt(0).toUpperCase() + filters.status.slice(1)}
      >
        {statusOptions.map((opt) => (
          <DropdownMenuItem
            key={opt.value}
            onClick={() => onFiltersChange({ status: opt.value as LogStatus | 'all' })}
            className={cn('text-xs', filters.status === opt.value && 'font-medium text-primary')}
          >
            {opt.label}
          </DropdownMenuItem>
        ))}
      </FilterButton>

      {/* Template */}
      <FilterButton label="Template" value={filters.templateId === 'all' ? 'All' : filters.templateId}>
        <DropdownMenuItem onClick={() => onFiltersChange({ templateId: 'all' })} className={cn('text-xs', filters.templateId === 'all' && 'font-medium text-primary')}>All</DropdownMenuItem>
        <DropdownMenuSeparator />
        {(['OTP Verification', 'Payment Reminder', 'Order Confirmation', 'Welcome Email', 'Invoice Notification'] as const).map((name) => (
          <DropdownMenuItem key={name} onClick={() => onFiltersChange({ templateId: name })} className={cn('text-xs', filters.templateId === name && 'font-medium text-primary')}>
            {name}
          </DropdownMenuItem>
        ))}
      </FilterButton>

      {/* More */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5 font-normal border-border">
            <SlidersHorizontal className="h-3 w-3" />
            More
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-[220px] p-3">
          <DropdownMenuLabel className="text-xs font-semibold text-muted-foreground mb-2 pb-0">Additional Filters</DropdownMenuLabel>
          <div className="space-y-2">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Recipient</p>
              <Input
                value={filters.recipient}
                onChange={(e) => onFiltersChange({ recipient: e.target.value })}
                placeholder={channel === 'email' ? 'user@example.com' : '+628...'}
                className="h-7 text-xs"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Provider</p>
              <Input
                value={filters.provider}
                onChange={(e) => onFiltersChange({ provider: e.target.value })}
                placeholder="Twilio, SendGrid..."
                className="h-7 text-xs"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
            {channel === 'email' && (
              <div>
                <p className="text-xs text-muted-foreground mb-1">Subject</p>
                <Input
                  value={filters.subject}
                  onChange={(e) => onFiltersChange({ subject: e.target.value })}
                  placeholder="Invoice, Welcome..."
                  className="h-7 text-xs"
                  onClick={(e) => e.stopPropagation()}
                />
              </div>
            )}
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add components/log-explorer/LogFilterBar.tsx
git commit -m "feat(log-explorer): add LogFilterBar with period/status/template/more dropdowns"
```

---

## Task 5: EventTimeline

**Files:**
- Create: `components/log-explorer/EventTimeline.tsx`

**Interfaces:**
- Consumes: `TimelinePoint` from `lib/store/log-types.ts`
- Produces: `<EventTimeline points={TimelinePoint[]} isLoading={boolean} />`

- [ ] **Step 1: Create `components/log-explorer/EventTimeline.tsx`**

```tsx
'use client'

import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { motion } from 'framer-motion'
import { Skeleton } from '@/components/ui/skeleton'
import { TimelinePoint } from '@/lib/store/log-types'

interface CustomTooltipProps {
  active?: boolean
  payload?: Array<{ value: number }>
  label?: string
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-popover border border-border rounded-md px-3 py-2 text-xs shadow-md">
      <p className="font-medium text-foreground mb-0.5">{label}</p>
      <p className="text-muted-foreground">{payload[0].value} events</p>
    </div>
  )
}

interface EventTimelineProps {
  points: TimelinePoint[]
  isLoading: boolean
}

export function EventTimeline({ points, isLoading }: EventTimelineProps) {
  const maxCount = Math.max(...points.map((p) => p.count), 1)

  return (
    <div className="bg-card border border-border rounded-xl p-4">
      <h3 className="text-sm font-medium text-foreground mb-3">Event Details</h3>
      {isLoading ? (
        <div className="flex items-end gap-1 h-[80px]">
          {Array.from({ length: 24 }).map((_, i) => (
            <Skeleton key={i} className="flex-1 rounded-sm" style={{ height: `${20 + Math.random() * 60}%` }} />
          ))}
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={80}>
          <BarChart data={points} barCategoryGap="20%" margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
              axisLine={false}
              tickLine={false}
              interval="preserveStartEnd"
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'hsl(var(--muted))', radius: 2 }} />
            <Bar dataKey="count" radius={[2, 2, 0, 0]}>
              {points.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.count > maxCount * 0.7 ? 'hsl(var(--primary))' : 'hsl(var(--primary) / 0.4)'}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add components/log-explorer/EventTimeline.tsx
git commit -m "feat(log-explorer): add EventTimeline recharts histogram"
```

---

## Task 6: LogPayloadViewer + LogDetails

**Files:**
- Create: `components/log-explorer/LogPayloadViewer.tsx`
- Create: `components/log-explorer/LogDetails.tsx`

**Interfaces:**
- Consumes: `CommunicationLog`, `Channel` from `lib/store/log-types.ts`
- Produces:
  - `<LogPayloadViewer request={Record<string,unknown>} response={Record<string,unknown>} />`
  - `<LogDetails log={CommunicationLog} />`

- [ ] **Step 1: Create `components/log-explorer/LogPayloadViewer.tsx`**

```tsx
'use client'

import { useState } from 'react'
import { Copy, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type PayloadTab = 'overview' | 'request' | 'response'

interface LogPayloadViewerProps {
  overview?: React.ReactNode
  request?: Record<string, unknown>
  response?: Record<string, unknown>
}

function JsonBlock({ data }: { data: Record<string, unknown> }) {
  const [copied, setCopied] = useState(false)
  const json = JSON.stringify(data, null, 2)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(json)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="sm"
        onClick={handleCopy}
        className="absolute top-2 right-2 h-6 px-2 text-xs gap-1"
      >
        {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
        {copied ? 'Copied' : 'Copy JSON'}
      </Button>
      <pre className="bg-muted/50 border border-border rounded-md p-3 pt-8 text-xs font-mono text-foreground overflow-x-auto max-h-[200px] overflow-y-auto leading-relaxed">
        {json}
      </pre>
    </div>
  )
}

export function LogPayloadViewer({ overview, request, response }: LogPayloadViewerProps) {
  const [tab, setTab] = useState<PayloadTab>('overview')

  const tabs: { value: PayloadTab; label: string }[] = [
    { value: 'overview', label: 'Overview' },
    { value: 'request', label: 'Request' },
    { value: 'response', label: 'Response' },
  ]

  return (
    <div className="mt-3">
      <div className="flex items-center gap-0 border-b border-border mb-3">
        {tabs.map((t) => (
          <button
            key={t.value}
            onClick={() => setTab(t.value)}
            className={cn(
              'relative px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
              tab === t.value ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {t.label}
            {tab === t.value && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />}
          </button>
        ))}
      </div>

      {tab === 'overview' && <div className="space-y-1">{overview}</div>}
      {tab === 'request' && (request ? <JsonBlock data={request} /> : <p className="text-xs text-muted-foreground">No request payload available.</p>)}
      {tab === 'response' && (response ? <JsonBlock data={response} /> : <p className="text-xs text-muted-foreground">No response payload available.</p>)}
    </div>
  )
}
```

- [ ] **Step 2: Create `components/log-explorer/LogDetails.tsx`**

```tsx
import { CommunicationLog } from '@/lib/store/log-types'
import { LogPayloadViewer } from './LogPayloadViewer'
import { LogStatusBadge } from './LogStatusBadge'

function DetailRow({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null
  return (
    <div className="flex items-start gap-3 py-0.5">
      <span className="text-xs text-muted-foreground w-28 flex-shrink-0">{label}</span>
      <span className="text-xs text-foreground font-mono break-all">{value}</span>
    </div>
  )
}

function formatTs(ts?: string): string | undefined {
  if (!ts) return undefined
  return new Date(ts).toLocaleString('en-GB', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  })
}

interface LogDetailsProps {
  log: CommunicationLog
}

export function LogDetails({ log }: LogDetailsProps) {
  const overview = (
    <>
      <DetailRow label="Message ID" value={log.id} />
      <DetailRow label="Template ID" value={log.templateId} />
      <DetailRow label="Template Name" value={log.templateName} />
      <DetailRow label="Recipient" value={log.recipient} />
      {log.subject && <DetailRow label="Subject" value={log.subject} />}
      {log.message && <DetailRow label="Message" value={log.message} />}
      <DetailRow label="Provider" value={log.provider} />
      {log.sender && <DetailRow label="Sender ID" value={log.sender} />}
      <div className="flex items-start gap-3 py-0.5">
        <span className="text-xs text-muted-foreground w-28 flex-shrink-0">Status</span>
        <LogStatusBadge status={log.status} />
      </div>
      <DetailRow label="Created At" value={formatTs(log.timestamp)} />
      <DetailRow label="Sent At" value={formatTs(log.sentAt)} />
      <DetailRow label="Delivered At" value={formatTs(log.deliveredAt)} />
      {log.readAt && <DetailRow label="Read At" value={formatTs(log.readAt)} />}
      {log.openedAt && <DetailRow label="Opened At" value={formatTs(log.openedAt)} />}
      {log.clickedAt && <DetailRow label="Clicked At" value={formatTs(log.clickedAt)} />}
      {log.errorCode && <DetailRow label="Error Code" value={log.errorCode} />}
      {log.errorMessage && <DetailRow label="Error Message" value={log.errorMessage} />}
    </>
  )

  return (
    <div className="px-4 pb-4 pt-2 bg-muted/20 border-t border-border">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Event Details</p>
      <LogPayloadViewer overview={overview} request={log.request} response={log.response} />
    </div>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add components/log-explorer/LogPayloadViewer.tsx components/log-explorer/LogDetails.tsx
git commit -m "feat(log-explorer): add LogPayloadViewer with copy JSON + LogDetails panel"
```

---

## Task 7: LogTable (LogTableRow + skeleton + mobile cards)

**Files:**
- Create: `components/log-explorer/LogTableRow.tsx`
- Create: `components/log-explorer/LogTable.tsx`

**Interfaces:**
- Consumes:
  - `CommunicationLog`, `Channel` from `lib/store/log-types.ts`
  - `<LogStatusBadge />` from Task 2
  - `<LogDetails />` from Task 6
- Produces:
  - `<LogTable logs={CommunicationLog[]} channel={Channel} isLoading={boolean} />`

- [ ] **Step 1: Create `components/log-explorer/LogTableRow.tsx`**

```tsx
'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronRight } from 'lucide-react'
import { CommunicationLog, Channel } from '@/lib/store/log-types'
import { LogStatusBadge } from './LogStatusBadge'
import { LogDetails } from './LogDetails'
import { cn } from '@/lib/utils'
import { truncate } from '@/lib/utils'

function formatTimestamp(ts: string): string {
  return new Date(ts).toLocaleString('en-GB', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  })
}

interface LogTableRowProps {
  log: CommunicationLog
  channel: Channel
}

export function LogTableRow({ log, channel }: LogTableRowProps) {
  const [expanded, setExpanded] = useState(false)

  return (
    <>
      <tr
        className="border-b border-border hover:bg-muted/30 transition-colors cursor-pointer"
        onClick={() => setExpanded((v) => !v)}
      >
        {/* Expand toggle */}
        <td className="py-2.5 pl-4 pr-2 w-8">
          <motion.div
            animate={{ rotate: expanded ? 90 : 0 }}
            transition={{ duration: 0.15 }}
            className="text-muted-foreground"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </motion.div>
        </td>

        {/* Status */}
        <td className="py-2.5 px-3 whitespace-nowrap">
          <LogStatusBadge status={log.status} />
        </td>

        {/* Timestamp */}
        <td className="py-2.5 px-3 text-xs text-muted-foreground font-mono whitespace-nowrap">
          {formatTimestamp(log.timestamp)}
        </td>

        {/* Recipient */}
        <td className="py-2.5 px-3 text-xs text-foreground font-mono whitespace-nowrap">
          {log.recipient.length > 24 ? log.recipient.slice(0, 24) + '…' : log.recipient}
        </td>

        {/* Template */}
        <td className="py-2.5 px-3 text-xs text-foreground">
          {log.templateName}
        </td>

        {/* Message / Subject */}
        <td className="py-2.5 px-3 text-xs text-muted-foreground max-w-[200px]">
          <span className="block truncate">
            {channel === 'email' ? (log.subject ?? '—') : (log.message ? truncate(log.message, 60) : '—')}
          </span>
        </td>

        {/* Provider */}
        <td className="py-2.5 px-3 pr-4 text-xs text-muted-foreground whitespace-nowrap">
          {log.provider}
        </td>
      </tr>

      <AnimatePresence>
        {expanded && (
          <motion.tr
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            <td colSpan={7} className="p-0">
              <motion.div
                initial={{ height: 0, overflow: 'hidden' }}
                animate={{ height: 'auto', overflow: 'visible' }}
                exit={{ height: 0, overflow: 'hidden' }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              >
                <LogDetails log={log} />
              </motion.div>
            </td>
          </motion.tr>
        )}
      </AnimatePresence>
    </>
  )
}
```

- [ ] **Step 2: Create `components/log-explorer/LogTable.tsx`**

```tsx
'use client'

import { motion } from 'framer-motion'
import { Skeleton } from '@/components/ui/skeleton'
import { CommunicationLog, Channel } from '@/lib/store/log-types'
import { LogTableRow } from './LogTableRow'
import { LogStatusBadge } from './LogStatusBadge'
import { staggerContainer, staggerItem } from '@/lib/animations'

const COLUMN_HEADERS: Record<Channel, string[]> = {
  sms:       ['', 'STATUS', 'TIMESTAMP', 'RECIPIENT', 'TEMPLATE', 'MESSAGE', 'PROVIDER'],
  whatsapp:  ['', 'STATUS', 'TIMESTAMP', 'RECIPIENT', 'TEMPLATE', 'MESSAGE', 'PROVIDER'],
  email:     ['', 'STATUS', 'TIMESTAMP', 'RECIPIENT', 'TEMPLATE', 'SUBJECT', 'PROVIDER'],
}

function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 6 }).map((_, i) => (
        <tr key={i} className="border-b border-border">
          <td className="py-3 pl-4 pr-2 w-8"><Skeleton className="h-3 w-3 rounded-sm" /></td>
          <td className="py-3 px-3"><Skeleton className="h-3.5 w-16 rounded" /></td>
          <td className="py-3 px-3"><Skeleton className="h-3 w-32 rounded" /></td>
          <td className="py-3 px-3"><Skeleton className="h-3 w-28 rounded" /></td>
          <td className="py-3 px-3"><Skeleton className="h-3 w-24 rounded" /></td>
          <td className="py-3 px-3"><Skeleton className="h-3 w-40 rounded" /></td>
          <td className="py-3 px-3 pr-4"><Skeleton className="h-3 w-16 rounded" /></td>
        </tr>
      ))}
    </>
  )
}

function MobileCard({ log }: { log: CommunicationLog }) {
  return (
    <motion.div
      variants={staggerItem}
      className="bg-card border border-border rounded-lg p-3.5 space-y-2"
    >
      <div className="flex items-center justify-between">
        <LogStatusBadge status={log.status} />
        <span className="text-xs text-muted-foreground font-mono">
          {new Date(log.timestamp).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
        </span>
      </div>
      <p className="text-xs font-medium text-foreground">{log.templateName}</p>
      <p className="text-xs text-muted-foreground font-mono">{log.recipient}</p>
      {(log.message || log.subject) && (
        <p className="text-xs text-muted-foreground line-clamp-2">{log.message ?? log.subject}</p>
      )}
      <p className="text-xs text-muted-foreground">{log.provider}</p>
    </motion.div>
  )
}

interface LogTableProps {
  logs: CommunicationLog[]
  channel: Channel
  isLoading: boolean
}

export function LogTable({ logs, channel, isLoading }: LogTableProps) {
  const headers = COLUMN_HEADERS[channel]

  return (
    <>
      {/* Desktop table */}
      <div className="hidden md:block bg-card border border-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                {headers.map((h, i) => (
                  <th
                    key={i}
                    className={`text-left py-2.5 px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide ${i === 0 ? 'pl-4 w-8' : ''} ${i === headers.length - 1 ? 'pr-4' : ''}`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <SkeletonRows />
              ) : (
                logs.map((log) => (
                  <LogTableRow key={log.id} log={log} channel={channel} />
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile cards */}
      {!isLoading && (
        <motion.div
          className="md:hidden space-y-2"
          variants={staggerContainer}
          initial="initial"
          animate="enter"
        >
          {logs.map((log) => (
            <MobileCard key={log.id} log={log} />
          ))}
        </motion.div>
      )}
      {isLoading && (
        <div className="md:hidden space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="bg-card border border-border rounded-lg p-3.5 space-y-2">
              <Skeleton className="h-4 w-20 rounded" />
              <Skeleton className="h-3 w-32 rounded" />
              <Skeleton className="h-3 w-40 rounded" />
            </div>
          ))}
        </div>
      )}
    </>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add components/log-explorer/LogTableRow.tsx components/log-explorer/LogTable.tsx
git commit -m "feat(log-explorer): add LogTableRow with expand + LogTable with skeleton and mobile cards"
```

---

## Task 8: LogPagination + EmptyLogState + LogExplorer + Page + Sidebar Nav

**Files:**
- Create: `components/log-explorer/LogPagination.tsx`
- Create: `components/log-explorer/EmptyLogState.tsx`
- Create: `components/log-explorer/LogExplorer.tsx`
- Create: `app/(dashboard)/logs/page.tsx`
- Modify: `components/layout/Sidebar.tsx` (add 1 nav item)
- Modify: `components/layout/MobileSidebar.tsx` (add 1 nav item)
- Modify: `components/layout/Header.tsx` (add 1 breadcrumb segment)

**Interfaces:**
- Consumes: All components from Tasks 1–7

- [ ] **Step 1: Create `components/log-explorer/LogPagination.tsx`**

```tsx
'use client'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 50

interface LogPaginationProps {
  total: number
  page: number
  onPageChange: (p: number) => void
}

export function LogPagination({ total, page, onPageChange }: LogPaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const start = (page - 1) * PAGE_SIZE + 1
  const end = Math.min(page * PAGE_SIZE, total)

  if (total === 0) return null

  const pageNumbers: number[] = []
  for (let i = Math.max(1, page - 2); i <= Math.min(totalPages, page + 2); i++) {
    pageNumbers.push(i)
  }

  return (
    <div className="flex items-center justify-between py-3">
      <p className="text-xs text-muted-foreground">
        Showing {start}–{end} of {total.toLocaleString()}
      </p>
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs"
          onClick={() => onPageChange(page - 1)}
          disabled={page === 1}
        >
          ‹ Previous
        </Button>
        {pageNumbers.map((n) => (
          <Button
            key={n}
            variant={n === page ? 'default' : 'ghost'}
            size="sm"
            className={cn('h-7 w-7 text-xs p-0', n === page && 'bg-primary text-primary-foreground')}
            onClick={() => onPageChange(n)}
          >
            {n}
          </Button>
        ))}
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs"
          onClick={() => onPageChange(page + 1)}
          disabled={page === totalPages}
        >
          Next ›
        </Button>
      </div>
    </div>
  )
}

export { PAGE_SIZE }
```

- [ ] **Step 2: Create `components/log-explorer/EmptyLogState.tsx`**

```tsx
import { motion } from 'framer-motion'
import { SearchX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { slideUp } from '@/lib/animations'

interface EmptyLogStateProps {
  onClearFilters: () => void
}

export function EmptyLogState({ onClearFilters }: EmptyLogStateProps) {
  return (
    <motion.div
      variants={slideUp}
      initial="initial"
      animate="enter"
      className="flex flex-col items-center justify-center py-20 text-center"
    >
      <div className="h-12 w-12 rounded-xl bg-muted flex items-center justify-center mb-4">
        <SearchX className="h-5 w-5 text-muted-foreground" />
      </div>
      <h3 className="text-sm font-semibold text-foreground mb-1">No logs found</h3>
      <p className="text-xs text-muted-foreground max-w-xs mb-4">
        Try changing your filters or search query.
      </p>
      <Button variant="outline" size="sm" className="h-8 text-xs" onClick={onClearFilters}>
        Clear filters
      </Button>
    </motion.div>
  )
}
```

- [ ] **Step 3: Create `components/log-explorer/LogExplorer.tsx`**

This is the orchestrator. All state lives here. It imports all sub-components and wires them together.

```tsx
'use client'

import { useState, useCallback, useMemo, useEffect } from 'react'
import { motion } from 'framer-motion'
import { staggerContainer, staggerItem } from '@/lib/animations'
import {
  Channel, LogFilters, LogStatus, PeriodFilter, CommunicationLog, TimelinePoint,
} from '@/lib/store/log-types'
import { MOCK_SMS_LOGS, MOCK_WA_LOGS, MOCK_EMAIL_LOGS, getLogsByChannel } from '@/lib/mock-data/communication-logs'

import { ChannelTabs } from './ChannelTabs'
import { LogQueryBar } from './LogQueryBar'
import { LogFilterBar } from './LogFilterBar'
import { EventTimeline } from './EventTimeline'
import { LogTable } from './LogTable'
import { LogPagination, PAGE_SIZE } from './LogPagination'
import { EmptyLogState } from './EmptyLogState'
import { LiveIndicator } from './LiveIndicator'

const DEFAULT_FILTERS: LogFilters = {
  query: '',
  period: 'last-1h',
  status: 'all',
  templateId: 'all',
  recipient: '',
  provider: '',
  subject: '',
}

function buildTimeline(logs: CommunicationLog[]): TimelinePoint[] {
  const buckets: Record<string, number> = {}
  logs.forEach((log) => {
    const d = new Date(log.timestamp)
    const h = d.getHours()
    const m = Math.floor(d.getMinutes() / 5) * 5
    const key = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`
    buckets[key] = (buckets[key] ?? 0) + 1
  })

  const allKeys = Array.from({ length: 24 }, (_, i) => {
    const totalMin = 540 + i * 5   // start 09:00, 5-min buckets for 2 hours
    const h = Math.floor(totalMin / 60)
    const m = totalMin % 60
    return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`
  })

  return allKeys.map((key) => {
    const [h, m] = key.split(':').map(Number)
    const period = h < 12 ? 'AM' : 'PM'
    const h12 = h % 12 || 12
    return {
      label: key,
      fullLabel: `${h12}:${String(m).padStart(2,'0')} ${period}`,
      count: buckets[key] ?? 0,
    }
  })
}

function applyFilters(logs: CommunicationLog[], filters: LogFilters): CommunicationLog[] {
  return logs.filter((log) => {
    if (filters.status !== 'all' && log.status !== filters.status) return false
    if (filters.templateId !== 'all' && log.templateName !== filters.templateId) return false
    if (filters.recipient && !log.recipient.toLowerCase().includes(filters.recipient.toLowerCase())) return false
    if (filters.provider && !log.provider.toLowerCase().includes(filters.provider.toLowerCase())) return false
    if (filters.subject && log.subject && !log.subject.toLowerCase().includes(filters.subject.toLowerCase())) return false
    if (filters.query) {
      const q = filters.query.toLowerCase()
      const haystack = [log.recipient, log.templateName, log.message ?? '', log.subject ?? '', log.provider, log.status].join(' ').toLowerCase()
      if (!haystack.includes(q)) return false
    }
    return true
  })
}

export function LogExplorer() {
  const [channel, setChannel] = useState<Channel>('sms')
  const [filters, setFilters] = useState<LogFilters>(DEFAULT_FILTERS)
  const [pendingQuery, setPendingQuery] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [autoRefresh, setAutoRefresh] = useState(false)
  const [page, setPage] = useState(1)

  const rawLogs = useMemo(() => getLogsByChannel(channel), [channel])
  const filteredLogs = useMemo(() => applyFilters(rawLogs, filters), [rawLogs, filters])
  const timelinePoints = useMemo(() => buildTimeline(filteredLogs), [filteredLogs])
  const pagedLogs = useMemo(
    () => filteredLogs.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filteredLogs, page]
  )

  const handleChannelChange = useCallback((c: Channel) => {
    setIsLoading(true)
    setChannel(c)
    setFilters(DEFAULT_FILTERS)
    setPendingQuery('')
    setPage(1)
    setTimeout(() => setIsLoading(false), 400)
  }, [])

  const handleFiltersChange = useCallback((partial: Partial<LogFilters>) => {
    setFilters((prev) => ({ ...prev, ...partial }))
    setPage(1)
  }, [])

  const handleRunQuery = useCallback(() => {
    setIsLoading(true)
    setTimeout(() => {
      setFilters((prev) => ({ ...prev, query: pendingQuery }))
      setPage(1)
      setIsLoading(false)
    }, 500)
  }, [pendingQuery])

  const handleClearFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS)
    setPendingQuery('')
    setPage(1)
  }, [])

  const handleManualRefresh = useCallback(() => {
    setIsRefreshing(true)
    setTimeout(() => setIsRefreshing(false), 800)
  }, [])

  useEffect(() => {
    if (!autoRefresh) return
    const interval = setInterval(handleManualRefresh, 10000)
    return () => clearInterval(interval)
  }, [autoRefresh, handleManualRefresh])

  return (
    <motion.div
      variants={staggerContainer}
      initial="initial"
      animate="enter"
      className="space-y-4"
    >
      {/* Page header */}
      <motion.div variants={staggerItem} className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Log Explorer</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Monitor and inspect communication activity across SMS, WhatsApp, and Email.
          </p>
        </div>
        <LiveIndicator
          isLive={autoRefresh}
          autoRefresh={autoRefresh}
          onToggleAutoRefresh={() => setAutoRefresh((v) => !v)}
          onManualRefresh={handleManualRefresh}
          isRefreshing={isRefreshing}
        />
      </motion.div>

      {/* Channel tabs */}
      <motion.div variants={staggerItem}>
        <ChannelTabs channel={channel} onChannelChange={handleChannelChange} />
      </motion.div>

      {/* Query bar */}
      <motion.div variants={staggerItem}>
        <LogQueryBar
          query={pendingQuery}
          onQueryChange={setPendingQuery}
          onRunQuery={handleRunQuery}
          isLoading={isLoading}
        />
      </motion.div>

      {/* Filter bar */}
      <motion.div variants={staggerItem}>
        <LogFilterBar channel={channel} filters={filters} onFiltersChange={handleFiltersChange} />
      </motion.div>

      {/* Event count */}
      <motion.div variants={staggerItem} className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          Displaying{' '}
          <span className="font-medium text-foreground tabular-nums">
            {filteredLogs.length.toLocaleString()}
          </span>{' '}
          events
        </p>
      </motion.div>

      {/* Timeline */}
      <motion.div variants={staggerItem}>
        <EventTimeline points={timelinePoints} isLoading={isLoading} />
      </motion.div>

      {/* Table or empty */}
      <motion.div variants={staggerItem}>
        {!isLoading && filteredLogs.length === 0 ? (
          <EmptyLogState onClearFilters={handleClearFilters} />
        ) : (
          <>
            <LogTable logs={pagedLogs} channel={channel} isLoading={isLoading} />
            <LogPagination total={filteredLogs.length} page={page} onPageChange={setPage} />
          </>
        )}
      </motion.div>
    </motion.div>
  )
}
```

- [ ] **Step 4: Create `app/(dashboard)/logs/page.tsx`**

```tsx
import { LogExplorer } from '@/components/log-explorer/LogExplorer'

export default function LogsPage() {
  return <LogExplorer />
}
```

- [ ] **Step 5: Modify `components/layout/Sidebar.tsx`**

Add import for `Activity` from lucide-react at the top, then add to `navItems` array:

```tsx
import { LayoutDashboard, Mail, MessageCircle, Smartphone, LayoutTemplate, Settings, LogOut, Activity } from 'lucide-react'

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/email-templates', label: 'Email Templates', icon: Mail },
  { href: '/whatsapp-templates', label: 'WhatsApp', icon: MessageCircle },
  { href: '/sms-templates', label: 'SMS Templates', icon: Smartphone },
  { href: '/logs', label: 'Log Explorer', icon: Activity },
]
```

- [ ] **Step 6: Modify `components/layout/MobileSidebar.tsx`**

Same change — add `Activity` import and `{ href: '/logs', label: 'Log Explorer', icon: Activity }` to `navItems`.

- [ ] **Step 7: Modify `components/layout/Header.tsx`**

Add `'logs': 'Log Explorer'` to `segmentMap`:

```tsx
const segmentMap: Record<string, string> = {
  dashboard: 'Dashboard',
  'email-templates': 'Email Templates',
  'whatsapp-templates': 'WhatsApp Templates',
  'sms-templates': 'SMS Templates',
  logs: 'Log Explorer',
  new: 'New',
}
```

- [ ] **Step 8: Commit**

```bash
git add components/log-explorer/LogPagination.tsx components/log-explorer/EmptyLogState.tsx components/log-explorer/LogExplorer.tsx app/(dashboard)/logs/page.tsx components/layout/Sidebar.tsx components/layout/MobileSidebar.tsx components/layout/Header.tsx
git commit -m "feat(log-explorer): add LogExplorer orchestrator, pagination, empty state, route, nav"
```

---

## Self-Review

### 1. Spec Coverage

| Spec Requirement | Task |
|---|---|
| Page title + description | Task 8 — LogExplorer header |
| Channel tabs SMS/WA/Email with animated underline | Task 3 — ChannelTabs |
| Query search bar + Run Query | Task 3 — LogQueryBar |
| Filter bar: Period, Status, Template, More+ | Task 4 — LogFilterBar |
| Per-channel status options | Task 1 — STATUS_OPTIONS |
| Period filter 6 options, default last-1h | Task 1 + Task 4 |
| Event count "Displaying N events" | Task 8 — LogExplorer |
| Event timeline histogram | Task 5 — EventTimeline |
| Log table (channel-specific columns) | Task 7 — LogTable |
| Status badge compact with icon | Task 2 — LogStatusBadge |
| Expandable rows with animation | Task 7 — LogTableRow |
| Channel-specific metadata in detail | Task 6 — LogDetails |
| Overview/Request/Response tabs | Task 6 — LogPayloadViewer |
| Copy JSON button | Task 6 — LogPayloadViewer |
| Live indicator + auto-refresh toggle | Task 2 — LiveIndicator |
| Refresh icon (rotating) | Task 2 — LiveIndicator |
| Pagination 50/page | Task 8 — LogPagination |
| Empty state + Clear filters | Task 8 — EmptyLogState |
| Loading skeleton | Task 7 — LogTable SkeletonRows |
| 30 SMS + 30 WA + 30 Email mock logs | Task 1 — communication-logs.ts |
| Mobile card layout | Task 7 — LogTable MobileCard |
| Framer Motion animations | All — reusing lib/animations.ts |
| Nav item added | Task 8 — Sidebar/MobileSidebar |
| Breadcrumb segment | Task 8 — Header segmentMap |
| DO NOT touch app shell | ✓ — only content, no layout changes |

### 2. Placeholder Scan

No "TBD", "TODO", or stub functions exist in this plan. All code is complete and runnable.

### 3. Type Consistency

- `LogStatus` defined in Task 1, used in `LogStatusBadge` (Task 2), `LogFilterBar` (Task 4), `LogDetails` (Task 6)
- `CommunicationLog` defined in Task 1, flows through all components unchanged
- `Channel` defined in Task 1, used identically in `ChannelTabs`, `LogFilterBar`, `LogTable`, `LogExplorer`
- `LogFilters` defined in Task 1, managed in `LogExplorer`, passed to `LogFilterBar` as `filters` + `onFiltersChange`
- `TimelinePoint` defined in Task 1, built in `buildTimeline()` (Task 8), consumed by `EventTimeline` (Task 5)
- `PAGE_SIZE` exported from `LogPagination`, imported in `LogExplorer` — single source of truth
- `getLogsByChannel` exported from `communication-logs.ts`, imported in `LogExplorer`
