import { ChannelConfig, RateLimitConfig, RetryConfig, ChannelAccount } from '@/lib/store/delivery-types'

const CHANNEL_CAPABILITIES = [
  { key: 'text', label: 'Text Message', description: 'Send plain text messages to recipients.' },
  { key: 'image', label: 'Image / Document', description: 'Send images, PDFs, and other document types.' },
  { key: 'attachment', label: 'Attachment', description: 'Allow file attachments to be sent alongside messages.' },
  { key: 'template', label: 'Template Message', description: 'Use pre-approved templates for outbound delivery.' },
]

export const DEFAULT_CHANNEL_CONFIGS: ChannelConfig[] = [
  {
    channel: 'whatsapp',
    enabled: true,
    capabilities: CHANNEL_CAPABILITIES.map(c => ({ ...c, enabled: true })),
  },
  {
    channel: 'sms',
    enabled: true,
    capabilities: CHANNEL_CAPABILITIES.map(c => ({
      ...c,
      enabled: c.key === 'text' || c.key === 'template',
    })),
  },
  {
    channel: 'email',
    enabled: true,
    capabilities: CHANNEL_CAPABILITIES.map(c => ({ ...c, enabled: true })),
  },
]

export const DEFAULT_RATE_LIMITS: RateLimitConfig[] = [
  { channel: 'whatsapp', enabled: true, limit: 100, queueBehavior: 'delay', throttle_ms: 0 },
  { channel: 'sms', enabled: true, limit: 500, queueBehavior: 'delay', throttle_ms: 0 },
  { channel: 'email', enabled: true, limit: 1000, queueBehavior: 'delay', throttle_ms: 0 },
]

export const DEFAULT_RETRY_CONFIGS: RetryConfig[] = [
  { channel: 'whatsapp', enabled: true, maxAttempts: 3, initialDelay: 30, finalAction: 'mark-failed' },
  { channel: 'sms', enabled: true, maxAttempts: 5, initialDelay: 10, finalAction: 'mark-failed' },
  { channel: 'email', enabled: true, maxAttempts: 4, initialDelay: 60, finalAction: 'mark-failed' },
]

export const DEFAULT_ACCOUNTS: ChannelAccount[] = [
  {
    id: 'email-primary',
    channel: 'email',
    name: 'Primary SMTP',
    isDefault: true,
    enabled: true,
    config: { host: 'smtp.example.com', port: '587', username: 'noreply@example.com', password: '', fromAddress: 'noreply@example.com', fromName: 'Example Platform', encryption: 'tls' },
  },
  {
    id: 'email-marketing',
    channel: 'email',
    name: 'Marketing SMTP',
    isDefault: false,
    enabled: true,
    config: { host: 'smtp.sendgrid.net', port: '587', username: 'apikey', password: '', fromAddress: 'marketing@example.com', fromName: 'Marketing Team', encryption: 'tls' },
  },
  {
    id: 'wa-primary',
    channel: 'whatsapp',
    name: 'Main WA Business',
    isDefault: true,
    enabled: true,
    config: { phoneNumberId: '', apiUrl: 'https://graph.facebook.com/v18.0', token: '' },
  },
  {
    id: 'sms-primary',
    channel: 'sms',
    name: 'Primary SMS',
    isDefault: true,
    enabled: true,
    config: { provider: 'twilio', senderId: 'MYAPP', apiKey: '' },
  },
]
