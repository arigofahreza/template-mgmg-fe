'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MessageCircle, Smartphone, Mail, Plus, Edit2, Trash2, X, Eye, EyeOff, Star } from 'lucide-react'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { ChannelAccount, DeliveryChannel } from '@/lib/store/delivery-types'
import { slideUp } from '@/lib/animations'

const CHANNEL_META: Record<DeliveryChannel, { label: string; Icon: React.ComponentType<{ className?: string }> }> = {
  whatsapp: { label: 'WhatsApp', Icon: MessageCircle },
  sms: { label: 'SMS', Icon: Smartphone },
  email: { label: 'Email', Icon: Mail },
}

const SMS_PROVIDERS = [
  { value: 'twilio', label: 'Twilio' },
  { value: 'nexmo', label: 'Vonage (Nexmo)' },
  { value: 'infobip', label: 'Infobip' },
  { value: 'custom', label: 'Custom' },
]

const EMAIL_ENCRYPTION = [
  { value: 'tls', label: 'STARTTLS (port 587)' },
  { value: 'ssl', label: 'SSL/TLS (port 465)' },
  { value: 'none', label: 'None (port 25)' },
]

function generateId(): string {
  return Math.random().toString(36).slice(2, 10)
}

function blankAccount(channel: DeliveryChannel): ChannelAccount {
  if (channel === 'email') return {
    id: generateId(), channel, name: '', isDefault: false, enabled: true,
    config: { host: '', port: '587', username: '', password: '', fromAddress: '', fromName: '', encryption: 'tls' },
  }
  if (channel === 'whatsapp') return {
    id: generateId(), channel, name: '', isDefault: false, enabled: true,
    config: { phoneNumberId: '', apiUrl: 'https://graph.facebook.com/v18.0', token: '' },
  }
  return {
    id: generateId(), channel, name: '', isDefault: false, enabled: true,
    config: { provider: 'twilio', senderId: '', apiKey: '' },
  }
}

function PasswordInput({ value, onChange, placeholder, id }: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  id?: string
}) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <Input
        id={id}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-8 pr-8"
      />
      <button
        type="button"
        onClick={() => setShow(s => !s)}
        className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
        aria-label={show ? 'Hide' : 'Show'}
      >
        {show ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
      </button>
    </div>
  )
}

function FieldRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      {children}
    </div>
  )
}

function EmailForm({ config, onChange }: { config: Record<string, string>; onChange: (k: string, v: string) => void }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-4">
        <FieldRow label="SMTP Host">
          <Input value={config.host} onChange={e => onChange('host', e.target.value)} className="h-8" placeholder="smtp.example.com" />
        </FieldRow>
        <FieldRow label="Port">
          <Input value={config.port} onChange={e => onChange('port', e.target.value)} className="h-8 w-full" placeholder="587" />
        </FieldRow>
        <FieldRow label="Username">
          <Input value={config.username} onChange={e => onChange('username', e.target.value)} className="h-8" placeholder="user@example.com" />
        </FieldRow>
        <FieldRow label="Password">
          <PasswordInput value={config.password} onChange={v => onChange('password', v)} placeholder="••••••••" />
        </FieldRow>
        <FieldRow label="From Address">
          <Input value={config.fromAddress} onChange={e => onChange('fromAddress', e.target.value)} className="h-8" type="email" placeholder="noreply@example.com" />
        </FieldRow>
        <FieldRow label="From Name">
          <Input value={config.fromName} onChange={e => onChange('fromName', e.target.value)} className="h-8" placeholder="Platform Name" />
        </FieldRow>
        <FieldRow label="Encryption">
          <Select value={config.encryption} onValueChange={v => onChange('encryption', v)}>
            <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
            <SelectContent>
              {EMAIL_ENCRYPTION.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </FieldRow>
      </div>
    </>
  )
}

function WhatsAppForm({ config, onChange }: { config: Record<string, string>; onChange: (k: string, v: string) => void }) {
  return (
    <div className="grid grid-cols-2 gap-4">
      <FieldRow label="Phone Number ID">
        <Input value={config.phoneNumberId} onChange={e => onChange('phoneNumberId', e.target.value)} className="h-8" placeholder="1234567890" />
      </FieldRow>
      <FieldRow label="API URL">
        <Input value={config.apiUrl} onChange={e => onChange('apiUrl', e.target.value)} className="h-8" />
      </FieldRow>
      <div className="col-span-2">
        <FieldRow label="Access Token">
          <PasswordInput value={config.token} onChange={v => onChange('token', v)} placeholder="Bearer token from Meta dashboard" />
        </FieldRow>
      </div>
    </div>
  )
}

function SMSForm({ config, onChange }: { config: Record<string, string>; onChange: (k: string, v: string) => void }) {
  return (
    <div className="grid grid-cols-2 gap-4">
      <FieldRow label="Provider">
        <Select value={config.provider} onValueChange={v => onChange('provider', v)}>
          <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
          <SelectContent>
            {SMS_PROVIDERS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </FieldRow>
      <FieldRow label="Sender ID">
        <Input value={config.senderId} onChange={e => onChange('senderId', e.target.value)} className="h-8" placeholder="MYAPP" maxLength={11} />
      </FieldRow>
      <div className="col-span-2">
        <FieldRow label="API Key / Auth Token">
          <PasswordInput value={config.apiKey} onChange={v => onChange('apiKey', v)} placeholder="API key or auth token" />
        </FieldRow>
      </div>
    </div>
  )
}

interface AccountManagementProps {
  accounts: ChannelAccount[]
  onChange: (accounts: ChannelAccount[]) => void
}

export function AccountManagement({ accounts, onChange }: AccountManagementProps) {
  const [activeChannel, setActiveChannel] = useState<DeliveryChannel>('email')
  const [draft, setDraft] = useState<ChannelAccount | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const channelAccounts = accounts.filter(a => a.channel === activeChannel)

  const updateDraft = (partial: Partial<ChannelAccount>) =>
    setDraft(prev => prev ? { ...prev, ...partial } : null)

  const updateDraftConfig = (key: string, value: string) =>
    setDraft(prev => prev ? { ...prev, config: { ...prev.config, [key]: value } } : null)

  const openAdd = () => setDraft(blankAccount(activeChannel))
  const openEdit = (account: ChannelAccount) => setDraft({ ...account, config: { ...account.config } })
  const closeEditor = () => setDraft(null)

  const commitSave = () => {
    if (!draft || !draft.name.trim()) return
    const isNew = !accounts.find(a => a.id === draft.id)
    let updated = isNew
      ? [...accounts, draft]
      : accounts.map(a => a.id === draft.id ? draft : a)
    if (draft.isDefault) {
      updated = updated.map(a =>
        a.channel === draft.channel && a.id !== draft.id ? { ...a, isDefault: false } : a
      )
    }
    onChange(updated)
    setDraft(null)
  }

  const commitDelete = (id: string) => {
    onChange(accounts.filter(a => a.id !== id))
    setDeletingId(null)
  }

  const setAsDefault = (id: string) => {
    onChange(accounts.map(a =>
      a.channel === activeChannel ? { ...a, isDefault: a.id === id } : a
    ))
  }

  const isEditorNew = draft ? !accounts.find(a => a.id === draft.id) : false

  return (
    <div className="space-y-4">
      {/* Channel tabs */}
      <div role="tablist" aria-label="Channel" className="flex gap-0 border-b border-border overflow-x-auto">
        {(['email', 'whatsapp', 'sms'] as DeliveryChannel[]).map(ch => {
          const meta = CHANNEL_META[ch]
          const isActive = activeChannel === ch
          const count = accounts.filter(a => a.channel === ch).length
          return (
            <button
              key={ch}
              role="tab"
              aria-selected={isActive}
              onClick={() => { setActiveChannel(ch); setDraft(null); setDeletingId(null) }}
              className={cn(
                'flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap',
                isActive
                  ? 'border-primary text-foreground font-semibold'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              )}
            >
              <meta.Icon className="h-3.5 w-3.5" />
              {meta.label}
              <span className={cn(
                'ml-0.5 text-xs tabular-nums rounded-full px-1.5 py-0.5 font-medium min-w-[18px] text-center',
                isActive ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
              )}>
                {count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Accounts list */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        {/* List header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
          <div>
            <h3 className="text-sm font-semibold text-foreground">{CHANNEL_META[activeChannel].label} Accounts</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {activeChannel === 'email' && 'Multiple SMTP accounts — templates can specify which account to use for delivery.'}
              {activeChannel === 'whatsapp' && 'Multiple WhatsApp Business API accounts — assign different accounts per template.'}
              {activeChannel === 'sms' && 'Multiple SMS gateway accounts — assign different accounts per template.'}
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={openAdd} className="h-7 px-2.5 text-xs gap-1">
            <Plus className="h-3 w-3" />
            Add Account
          </Button>
        </div>

        {/* Account rows */}
        {channelAccounts.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-muted-foreground">
            No accounts configured. Add one to get started.
          </div>
        ) : (
          <div className="divide-y divide-border">
            {channelAccounts.map(account => (
              <div
                key={account.id}
                className={cn(
                  'flex items-center gap-3 px-5 py-3 transition-colors',
                  draft?.id === account.id ? 'bg-primary/5' : 'hover:bg-muted/20'
                )}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-foreground truncate">{account.name}</span>
                    {account.isDefault && (
                      <span className="flex items-center gap-0.5 text-xs font-medium text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 rounded-full px-1.5 py-0.5">
                        <Star className="h-2.5 w-2.5 fill-current" />
                        Default
                      </span>
                    )}
                    <span className={cn(
                      'text-xs font-medium rounded-full px-1.5 py-0.5',
                      account.enabled
                        ? 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-950/40'
                        : 'text-muted-foreground bg-muted'
                    )}>
                      {account.enabled ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">
                    {activeChannel === 'email' && account.config.host && `${account.config.host}:${account.config.port} · ${account.config.fromAddress}`}
                    {activeChannel === 'whatsapp' && account.config.phoneNumberId && `Phone ID: ${account.config.phoneNumberId}`}
                    {activeChannel === 'sms' && account.config.provider && `${SMS_PROVIDERS.find(p => p.value === account.config.provider)?.label ?? account.config.provider} · ${account.config.senderId}`}
                  </p>
                </div>

                <div className="flex items-center gap-1 flex-shrink-0">
                  {!account.isDefault && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setAsDefault(account.id)}
                      className="h-7 px-2 text-xs text-muted-foreground"
                    >
                      Set default
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openEdit(account)}
                    className="h-7 px-2 text-xs"
                  >
                    <Edit2 className="h-3 w-3 mr-1" />
                    Edit
                  </Button>
                  {deletingId === account.id ? (
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => commitDelete(account.id)}
                        className="h-7 px-2 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                      >
                        Confirm
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeletingId(null)}
                        className="h-7 px-2 text-xs"
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeletingId(account.id)}
                      className="h-7 w-7 px-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      aria-label="Delete account"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Inline editor */}
      <AnimatePresence>
        {draft && (
          <motion.div key="editor" variants={slideUp} initial="initial" animate="enter" exit="exit">
            <div className="bg-card border border-border rounded-xl overflow-hidden">
              {/* Editor header */}
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
                <h3 className="text-sm font-semibold text-foreground">
                  {isEditorNew ? `New ${CHANNEL_META[activeChannel].label} Account` : `Edit "${draft.name}"`}
                </h3>
                <Button variant="ghost" size="icon-sm" onClick={closeEditor} aria-label="Close editor">
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>

              <div className="px-5 py-5 space-y-5">
                {/* Common fields */}
                <div className="grid grid-cols-2 gap-4">
                  <FieldRow label="Account Name">
                    <Input
                      value={draft.name}
                      onChange={e => updateDraft({ name: e.target.value })}
                      className="h-8"
                      placeholder="e.g. Primary SMTP"
                    />
                  </FieldRow>
                </div>

                <div className="flex items-center gap-6 pb-4 border-b border-border">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <Switch
                      checked={draft.enabled}
                      onCheckedChange={v => updateDraft({ enabled: v })}
                      aria-label="Enable account"
                    />
                    <span className="text-sm text-foreground">Enabled</span>
                  </label>
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <Switch
                      checked={draft.isDefault}
                      onCheckedChange={v => updateDraft({ isDefault: v })}
                      aria-label="Set as default"
                    />
                    <span className="text-sm text-foreground">Default account</span>
                  </label>
                </div>

                {/* Channel-specific fields */}
                {activeChannel === 'email' && (
                  <EmailForm config={draft.config} onChange={updateDraftConfig} />
                )}
                {activeChannel === 'whatsapp' && (
                  <WhatsAppForm config={draft.config} onChange={updateDraftConfig} />
                )}
                {activeChannel === 'sms' && (
                  <SMSForm config={draft.config} onChange={updateDraftConfig} />
                )}

                {/* Actions */}
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                  <Button variant="outline" size="sm" onClick={closeEditor}>
                    Cancel
                  </Button>
                  <Button size="sm" onClick={commitSave} disabled={!draft.name.trim()}>
                    {isEditorNew ? 'Add Account' : 'Save Changes'}
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
