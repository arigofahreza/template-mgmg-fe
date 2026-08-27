import type { ModuleDef } from '@/lib/types/admin'

export const SYSTEM_ROLES = ['maker', 'checker', 'superadmin']

export const MODULE_DEFS: ModuleDef[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    permissions: [
      {
        id: 'dashboard:view',
        label: 'View',
        rules: [
          { path: '/api/v1/dashboard/stats', method: 'GET' },
          { path: '/api/v1/dashboard/overview', method: 'GET' },
          { path: '/api/v1/dashboard/trend', method: 'GET' },
          { path: '/api/v1/dashboard/channel-performance', method: 'GET' },
          { path: '/api/v1/dashboard/top-templates', method: 'GET' },
          { path: '/api/v1/dashboard/status-distribution', method: 'GET' },
        ],
      },
    ],
  },
  {
    id: 'templates',
    label: 'Templates',
    permissions: [
      { id: 'templates:view', label: 'View', rules: [{ path: '/api/v1/templates', method: 'GET' }, { path: '/api/v1/templates/*', method: 'GET' }] },
      { id: 'templates:create', label: 'Create', rules: [{ path: '/api/v1/templates', method: 'POST' }] },
      { id: 'templates:edit', label: 'Edit', rules: [{ path: '/api/v1/templates/*', method: 'PUT' }] },
      { id: 'templates:delete', label: 'Delete', rules: [{ path: '/api/v1/templates/*', method: 'DELETE' }] },
    ],
  },
  {
    id: 'preferences',
    label: 'Preferences',
    permissions: [
      { id: 'preferences:view', label: 'View', rules: [{ path: '/api/v1/preferences', method: 'GET' }, { path: '/api/v1/preferences/*', method: 'GET' }] },
      { id: 'preferences:create', label: 'Create', rules: [{ path: '/api/v1/preferences', method: 'POST' }] },
      { id: 'preferences:edit', label: 'Edit', rules: [{ path: '/api/v1/preferences/*', method: 'PUT' }] },
      { id: 'preferences:delete', label: 'Delete', rules: [{ path: '/api/v1/preferences/*', method: 'DELETE' }] },
    ],
  },
  {
    id: 'logs',
    label: 'Log Explorer',
    permissions: [
      { id: 'logs:view', label: 'View', rules: [{ path: '/api/v1/logs', method: 'GET' }] },
    ],
  },
  {
    id: 'live-view',
    label: 'Live View',
    permissions: [
      { id: 'live-view:view', label: 'View', rules: [{ path: '/api/v1/ws/live-view', method: 'GET' }] },
    ],
  },
  {
    id: 'delivery',
    label: 'Delivery',
    permissions: [
      {
        id: 'delivery:view',
        label: 'View',
        rules: [
          { path: '/api/v1/delivery/rate-limits', method: 'GET' },
          { path: '/api/v1/delivery/rate-limits/*', method: 'GET' },
          { path: '/api/v1/delivery/retry-configs', method: 'GET' },
          { path: '/api/v1/delivery/retry-configs/*', method: 'GET' },
          { path: '/api/v1/delivery/channel-configs', method: 'GET' },
          { path: '/api/v1/delivery/channel-configs/*', method: 'GET' },
          { path: '/api/v1/delivery/accounts', method: 'GET' },
          { path: '/api/v1/delivery/accounts/*', method: 'GET' },
        ],
      },
      {
        id: 'delivery:edit',
        label: 'Edit',
        rules: [
          { path: '/api/v1/delivery/rate-limits/*', method: 'PUT' },
          { path: '/api/v1/delivery/retry-configs/*', method: 'PUT' },
          { path: '/api/v1/delivery/channel-configs/*', method: 'PUT' },
          { path: '/api/v1/delivery/accounts', method: 'POST' },
          { path: '/api/v1/delivery/accounts/*', method: 'PUT' },
          { path: '/api/v1/delivery/accounts/*', method: 'DELETE' },
        ],
      },
    ],
  },
  {
    id: 'data-source',
    label: 'Data Source',
    permissions: [
      {
        id: 'data-source:view',
        label: 'View',
        rules: [
          { path: '/api/v1/kafka/brokers', method: 'GET' },
          { path: '/api/v1/kafka/brokers/*', method: 'GET' },
          { path: '/api/v1/kafka/topics/messages', method: 'GET' },
        ],
      },
    ],
  },
  {
    id: 'workers',
    label: 'Workers',
    permissions: [
      {
        id: 'workers:view',
        label: 'View',
        rules: [
          { path: '/api/v1/workers', method: 'GET' },
          { path: '/api/v1/workers/*', method: 'GET' },
        ],
      },
      {
        id: 'workers:manage',
        label: 'Manage',
        rules: [
          { path: '/api/v1/workers', method: 'POST' },
          { path: '/api/v1/workers/*', method: 'PUT' },
          { path: '/api/v1/workers/*', method: 'DELETE' },
          { path: '/api/v1/workers/*', method: 'POST' },
        ],
      },
    ],
  },
  {
    id: 'admin',
    label: 'User & Role Management',
    permissions: [
      {
        id: 'admin:view',
        label: 'View',
        rules: [
          { path: '/api/v1/admin/users', method: 'GET' },
          { path: '/api/v1/admin/roles', method: 'GET' },
          { path: '/api/v1/admin/policies', method: 'GET' },
        ],
      },
      {
        id: 'admin:manage',
        label: 'Manage',
        rules: [
          { path: '/api/v1/admin/users', method: 'POST' },
          { path: '/api/v1/admin/users/*', method: 'PUT' },
          { path: '/api/v1/admin/users/*', method: 'DELETE' },
          { path: '/api/v1/admin/roles', method: 'POST' },
          { path: '/api/v1/admin/roles/*', method: 'DELETE' },
          { path: '/api/v1/admin/policies', method: 'POST' },
          { path: '/api/v1/admin/policies', method: 'DELETE' },
        ],
      },
    ],
  },
]
