export interface AdminUser {
  id: string
  email: string
  username: string
  role: string
  is_active: boolean
  created_at: string
}

export interface PolicyRule {
  role: string
  path: string
  method: string
}

export interface CreateUserPayload {
  email: string
  username: string
  password: string
  role: string
}

export interface UpdateUserPayload {
  role?: string
  is_active?: boolean
  username?: string
}

export interface PermissionDef {
  id: string
  label: string
  rules: { path: string; method: string }[]
}

export interface ModuleDef {
  id: string
  label: string
  permissions: PermissionDef[]
}
