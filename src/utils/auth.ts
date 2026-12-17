const TOKEN_KEY = 'ant-admin-token'
const REMEMBER_USERNAME_KEY = 'ant-admin:remember-username'

/** 读取登录凭证：勾选“记住我”存 localStorage，否则存 sessionStorage */
export function getToken(): string {
  try {
    return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

export function setToken(token: string, remember = true): void {
  clearToken()
  try {
    if (remember) {
      localStorage.setItem(TOKEN_KEY, token)
    } else {
      sessionStorage.setItem(TOKEN_KEY, token)
    }
  } catch {
    // 存储不可用时仅保留内存状态
  }
}

export function clearToken(): void {
  try {
    localStorage.removeItem(TOKEN_KEY)
    sessionStorage.removeItem(TOKEN_KEY)
  } catch {
    // ignore
  }
}

export function getRememberedUsername(): string {
  try {
    return localStorage.getItem(REMEMBER_USERNAME_KEY) || ''
  } catch {
    return ''
  }
}

export function setRememberedUsername(username: string, remember = true): void {
  try {
    if (remember) {
      localStorage.setItem(REMEMBER_USERNAME_KEY, username)
    } else {
      localStorage.removeItem(REMEMBER_USERNAME_KEY)
    }
  } catch {
    // ignore
  }
}
