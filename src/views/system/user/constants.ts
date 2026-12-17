import type { Gender } from '@/types'

export interface UserSelectOption<T = string | number> {
  label: string
  value: T
}

export const GENDER_OPTIONS: Array<UserSelectOption<Gender>> = [
  { label: '男', value: 'male' },
  { label: '女', value: 'female' },
  { label: '保密', value: 'unknown' },
]

export const GENDER_LABELS: Record<Gender, string> = {
  male: '男',
  female: '女',
  unknown: '保密',
}

export function getGenderLabel(gender?: Gender | string | null): string {
  if (!gender) return '—'
  return GENDER_LABELS[gender as Gender] || '保密'
}

export const USER_STATUS_OPTIONS: Array<UserSelectOption<0 | 1>> = [
  { label: '启用', value: 1 },
  { label: '停用', value: 0 },
]

export const USER_STATUS_LABELS: Record<0 | 1, string> = {
  0: '停用',
  1: '启用',
}
