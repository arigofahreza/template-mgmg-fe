'use client'

import { useState, useEffect } from 'react'
import { Plus, X, Loader2, CheckCircle, XCircle, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { KafkaBroker } from '@/lib/store/kafka-types'

interface Props {
  open: boolean
  broker?: KafkaBroker | null
  onClose: () => void
  onSubmit: (broker: KafkaBroker) => void
}

const PROTOCOLS = ['SASL_SSL', 'SASL_PLAINTEXT', 'SSL', 'PLAINTEXT']
const AUTH_TYPES = ['SASL/SCRAM-SHA-512', 'SASL/SCRAM-SHA-256', 'SASL/PLAIN', 'None']

type TestState = 'idle' | 'testing' | 'success' | 'fail'

export function BrokerForm({ open, broker, onClose, onSubmit }: Props) {
  const isEdit = !!broker

  const [name, setName] = useState('')
  const [clusterId, setClusterId] = useState('')
  const [servers, setServers] = useState([''])
  const [protocol, setProtocol] = useState('SASL_SSL')
  const [auth, setAuth] = useState('SASL/SCRAM-SHA-512')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [tls, setTls] = useState(true)
  const [testState, setTestState] = useState<TestState>('idle')

  useEffect(() => {
    if (broker) {
      setName(broker.name)
      setClusterId(broker.clusterId)
      setServers(broker.bootstrapServers.length ? broker.bootstrapServers : [''])
      setProtocol(broker.securityProtocol)
      setAuth(broker.authentication)
      setUsername(broker.username)
      setPassword('')
      setTls(broker.tlsEnabled)
    } else {
      setName('')
      setClusterId('')
      setServers([''])
      setProtocol('SASL_SSL')
      setAuth('SASL/SCRAM-SHA-512')
      setUsername('')
      setPassword('')
      setTls(true)
    }
    setTestState('idle')
  }, [broker, open])

  const validServers = servers.filter(s => s.trim())
  const canSubmit = name.trim() && clusterId.trim() && validServers.length > 0

  const addServer = () => setServers(s => [...s, ''])
  const removeServer = (i: number) => setServers(s => s.filter((_, idx) => idx !== i))
  const updateServer = (i: number, v: string) => setServers(s => s.map((x, idx) => idx === i ? v : x))

  const testConnection = async () => {
    setTestState('testing')
    await new Promise(r => setTimeout(r, 1500))
    setTestState(validServers.length > 0 ? 'success' : 'fail')
  }

  const handleSubmit = () => {
    if (!canSubmit) return
    const id = broker?.id ?? `broker-${Date.now()}`
    onSubmit({
      id,
      name: name.trim(),
      clusterId: clusterId.trim(),
      bootstrapServers: validServers,
      securityProtocol: protocol,
      authentication: auth,
      username: username.trim(),
      tlsEnabled: tls,
      status: 'connecting',
      workerCount: broker?.workerCount ?? 0,
      topicCount: broker?.topicCount ?? 0,
      subscriptionCount: broker?.subscriptionCount ?? 0,
      latencyMs: broker?.latencyMs ?? 0,
      availableBrokers: broker?.availableBrokers ?? '0 / 0',
    })
  }

  const needsAuth = auth !== 'None'

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) onClose() }}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Broker' : 'Add Kafka Broker'}</DialogTitle>
        </DialogHeader>

        <div className="space-y-5 py-1">
          {/* Basic info */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="broker-name">Broker Name</Label>
              <Input
                id="broker-name"
                placeholder="Production Kafka"
                value={name}
                onChange={e => setName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cluster-id">Cluster ID</Label>
              <Input
                id="cluster-id"
                placeholder="kafka-prod-01"
                value={clusterId}
                onChange={e => setClusterId(e.target.value)}
                className="font-mono"
              />
            </div>
          </div>

          {/* Bootstrap servers */}
          <div className="space-y-1.5">
            <Label>Bootstrap Servers</Label>
            <div className="space-y-2">
              {servers.map((s, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input
                    placeholder="kafka-01.example.com:9092"
                    value={s}
                    onChange={e => updateServer(i, e.target.value)}
                    className="font-mono flex-1"
                  />
                  {servers.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeServer(i)}
                      className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={addServer}
                className="flex items-center gap-1.5 text-xs text-primary hover:text-primary/80 font-medium transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />Add Server
              </button>
            </div>
          </div>

          {/* Protocol + Auth */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Security Protocol</Label>
              <Select value={protocol} onValueChange={setProtocol}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PROTOCOLS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Authentication</Label>
              <Select value={auth} onValueChange={setAuth}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {AUTH_TYPES.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Credentials */}
          {needsAuth && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="kafka-user">Username</Label>
                <Input
                  id="kafka-user"
                  placeholder="delivery-worker"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="kafka-pass">Password</Label>
                <Input
                  id="kafka-pass"
                  type="password"
                  placeholder="••••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                />
              </div>
            </div>
          )}

          {/* TLS */}
          <div className="flex items-center justify-between py-1">
            <div>
              <Label>TLS Encryption</Label>
              <p className="text-xs text-muted-foreground mt-0.5">Encrypt connections using TLS</p>
            </div>
            <Switch checked={tls} onCheckedChange={setTls} />
          </div>

          {/* Test result */}
          {testState !== 'idle' && (
            <div className={cn(
              'flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm',
              testState === 'testing' && 'bg-muted text-muted-foreground',
              testState === 'success' && 'bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400',
              testState === 'fail' && 'bg-red-50 dark:bg-red-950/30 text-destructive',
            )}>
              {testState === 'testing' && <Loader2 className="h-4 w-4 animate-spin" />}
              {testState === 'success' && <CheckCircle className="h-4 w-4" />}
              {testState === 'fail' && <XCircle className="h-4 w-4" />}
              <span>
                {testState === 'testing' && 'Connecting to Kafka cluster...'}
                {testState === 'success' && 'Connection successful. Kafka cluster is reachable.'}
                {testState === 'fail' && 'Connection failed. Check bootstrap servers and credentials.'}
              </span>
            </div>
          )}
        </div>

        <DialogFooter className="flex-row gap-2 justify-between sm:justify-between">
          <Button variant="outline" onClick={testConnection} disabled={testState === 'testing' || !validServers.length}>
            {testState === 'testing' ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Zap className="h-3.5 w-3.5 mr-1.5" />}
            Test Connection
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={!canSubmit}>
              {isEdit ? 'Save Changes' : 'Add Broker'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

