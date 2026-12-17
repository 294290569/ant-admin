<script setup lang="ts">
import { computed } from 'vue'
import { getInitial } from '@/utils/format'

const props = withDefaults(
  defineProps<{
    name?: string
    color?: string
    size?: number
  }>(),
  {
    name: '',
    color: '',
    size: 36,
  },
)

const FALLBACK_COLOR = '#1677ff'

function parseHex(color: string): [number, number, number] | null {
  const normalized = color.trim().replace('#', '')
  const full =
    normalized.length === 3
      ? normalized
          .split('')
          .map((char) => char + char)
          .join('')
      : normalized
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null
  return [
    Number.parseInt(full.slice(0, 2), 16),
    Number.parseInt(full.slice(2, 4), 16),
    Number.parseInt(full.slice(4, 6), 16),
  ]
}

function mixColor(base: string, target: string, ratio: number): string | null {
  const from = parseHex(base) || parseHex(FALLBACK_COLOR)
  const to = parseHex(target)
  if (!from || !to) return null
  const mixed = from.map((value, index) => Math.round(value * (1 - ratio) + to[index] * ratio))
  return `rgb(${mixed[0]}, ${mixed[1]}, ${mixed[2]})`
}

const avatarStyle = computed(() => {
  const base = props.color || FALLBACK_COLOR
  const darker = mixColor(base, '#0f172a', 0.28)
  return {
    width: `${props.size}px`,
    height: `${props.size}px`,
    minWidth: `${props.size}px`,
    fontSize: `${Math.max(12, Math.round(props.size * 0.38))}px`,
    background: darker
      ? `linear-gradient(135deg, ${base} 0%, ${darker} 100%)`
      : base,
  }
})
</script>

<template>
  <a-avatar
    class="user-avatar"
    :size="size"
    :style="avatarStyle"
    :alt="name ? `${name}的头像` : '用户头像'"
  >
    {{ getInitial(name) }}
  </a-avatar>
</template>

<style scoped lang="less">
.user-avatar {
  flex: 0 0 auto;
  color: #fff;
  font-weight: 600;
  letter-spacing: 0.01em;
  line-height: 1;
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.16);
  user-select: none;
}
</style>
