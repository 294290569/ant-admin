import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  getUserInfoApi,
  loginApi,
  logoutApi,
  updatePasswordApi,
  updateProfileApi,
} from '@/api/auth'
import {
  clearToken,
  getToken,
  setRememberedUsername,
  setToken,
} from '@/utils/auth'
import { resetUnauthorizedLock } from '@/utils/http'
import type {
  CurrentUserResult,
  LoginParams,
  LoginResult,
  PasswordPayload,
  ProfilePayload,
  UserItem,
} from '@/types'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(getToken())
  const user = ref<UserItem | null>(null)
  const roles = ref<string[]>([])
  const permissions = ref<string[]>([])

  const isLoggedIn = computed(() => Boolean(token.value))
  const isSuperAdmin = computed(() => permissions.value.includes('*:*:*'))

  function hasPermission(value?: string | string[]): boolean {
    if (value === undefined || value === null) return true
    const required = Array.isArray(value) ? value : [value]
    if (!required.length) return true
    if (isSuperAdmin.value) return true
    return required.some((code) => permissions.value.includes(code))
  }

  function hasRole(value: string | string[]): boolean {
    const required = Array.isArray(value) ? value : [value]
    return required.some((role) => roles.value.includes(role))
  }

  function applyUserInfo(info: CurrentUserResult): void {
    user.value = info.user
    roles.value = info.roles
    permissions.value = info.permissions
  }

  async function login(params: LoginParams): Promise<LoginResult> {
    const result = await loginApi(params)
    token.value = result.token
    setToken(result.token, params.remember !== false)
    setRememberedUsername(params.username, params.remember !== false)
    resetUnauthorizedLock()
    return result
  }

  async function fetchUserInfo(): Promise<CurrentUserResult> {
    const info = await getUserInfoApi()
    applyUserInfo(info)
    return info
  }

  async function updateProfile(payload: ProfilePayload): Promise<UserItem> {
    const updated = await updateProfileApi(payload)
    user.value = updated
    return updated
  }

  async function changePassword(payload: PasswordPayload): Promise<void> {
    await updatePasswordApi(payload)
  }

  async function logout(): Promise<void> {
    try {
      if (token.value) await logoutApi()
    } finally {
      resetAuth()
    }
  }

  function resetAuth(): void {
    token.value = ''
    user.value = null
    roles.value = []
    permissions.value = []
    clearToken()
  }

  return {
    token,
    user,
    roles,
    permissions,
    isLoggedIn,
    isSuperAdmin,
    hasPermission,
    hasRole,
    applyUserInfo,
    login,
    fetchUserInfo,
    updateProfile,
    changePassword,
    logout,
    resetAuth,
  }
})
