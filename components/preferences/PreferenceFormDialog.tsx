'use client'

import React, { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'
import { Preference, SegmentOption, PreferenceFormData, KanalPreferensi } from '@/lib/types/preferences'
import { createPreference, updatePreference } from '@/lib/api/preferences'

interface PreferenceFormDialogProps {
  open: boolean
  onClose: () => void
  onSuccess: () => void
  editTarget: Preference | null
  segments: SegmentOption[]
}

const EMPTY: PreferenceFormData = {
  cif: '',
  acct_no: '',
  no_hp: '',
  email: '',
  kanal_preferensi: 'email',
  status_langganan: 1,
  kode_segmen: null,
  segment_id: null,
}

export function PreferenceFormDialog({
  open,
  onClose,
  onSuccess,
  editTarget,
  segments,
}: PreferenceFormDialogProps): React.JSX.Element {
  const [form, setForm] = useState<PreferenceFormData>(EMPTY)
  const [saving, setSaving] = useState(false)
  const isEdit = !!editTarget

  useEffect(() => {
    if (editTarget) {
      setForm({
        cif: editTarget.cif,
        acct_no: editTarget.acct_no,
        no_hp: editTarget.no_hp,
        email: editTarget.email,
        kanal_preferensi: editTarget.kanal_preferensi,
        status_langganan: editTarget.status_langganan,
        kode_segmen: editTarget.kode_segmen,
        segment_id: editTarget.segment_id,
      })
    } else {
      setForm(EMPTY)
    }
  }, [editTarget, open])

  const setField = <K extends keyof PreferenceFormData>(k: K, v: PreferenceFormData[K]) =>
    setForm(prev => ({ ...prev, [k]: v }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.cif || !form.acct_no || !form.no_hp || !form.email) {
      toast.error('CIF, account number, phone, and email are required')
      return
    }
    setSaving(true)
    try {
      if (isEdit) {
        const { cif: _cif, ...rest } = form
        await updatePreference(editTarget!.cif, rest)
        toast.success('Preference updated')
      } else {
        await createPreference(form)
        toast.success('Preference created')
      }
      onSuccess()
      onClose()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Preference' : 'Add Preference'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="cif" className="text-xs">CIF *</Label>
              <Input
                id="cif"
                value={form.cif}
                onChange={(e) => setField('cif', e.target.value)}
                placeholder="e.g. 1234567890"
                className="h-8 text-sm"
                disabled={isEdit}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="acct_no" className="text-xs">Account No *</Label>
              <Input
                id="acct_no"
                value={form.acct_no}
                onChange={(e) => setField('acct_no', e.target.value)}
                placeholder="e.g. 0011223344"
                className="h-8 text-sm"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="no_hp" className="text-xs">Phone *</Label>
              <Input
                id="no_hp"
                value={form.no_hp}
                onChange={(e) => setField('no_hp', e.target.value)}
                placeholder="+628..."
                className="h-8 text-sm"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs">Email *</Label>
              <Input
                id="email"
                type="email"
                value={form.email}
                onChange={(e) => setField('email', e.target.value)}
                placeholder="user@example.com"
                className="h-8 text-sm"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Channel *</Label>
              <Select
                value={form.kanal_preferensi}
                onValueChange={(v) => setField('kanal_preferensi', v as KanalPreferensi)}
              >
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="email">Email</SelectItem>
                  <SelectItem value="sms">SMS</SelectItem>
                  <SelectItem value="whatsapp">WhatsApp</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Segment</Label>
              <Select
                value={form.segment_id ?? '__none__'}
                onValueChange={(v) => {
                  if (v === '__none__') {
                    setField('segment_id', null)
                    setField('kode_segmen', null)
                  } else {
                    const seg = segments.find(s => s.id === v)
                    setField('segment_id', v)
                    setField('kode_segmen', seg?.kode_segmen ?? null)
                  }
                }}
              >
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">None</SelectItem>
                  {segments.map(s => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.nama_template}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Switch
              id="status"
              checked={form.status_langganan === 1}
              onCheckedChange={(v) => setField('status_langganan', v ? 1 : 0)}
            />
            <Label htmlFor="status" className="text-sm cursor-pointer">
              Active subscription
            </Label>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? 'Saving...' : isEdit ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
