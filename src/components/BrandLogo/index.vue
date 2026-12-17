<script setup lang="ts">
withDefaults(
  defineProps<{
    size?: number
    showText?: boolean
    subtitle?: string
    light?: boolean
  }>(),
  {
    size: 36,
    showText: true,
    subtitle: '',
    light: false,
  },
)
</script>

<template>
  <div
    class="brand-logo"
    :class="{ 'brand-logo--light': light }"
    :style="{ '--logo-size': `${size}px` }"
  >
    <span class="brand-logo__mark" aria-hidden="true">
      <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M12 28L20 10L28 28"
          stroke="white"
          stroke-width="3.4"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <path d="M15.8 22.6H24.2" stroke="white" stroke-width="3.4" stroke-linecap="round" />
        <circle cx="30.6" cy="10.4" r="2.5" fill="#A8D1FF" />
      </svg>
    </span>
    <span v-if="showText" class="brand-logo__text">
      <span class="brand-logo__name">Ant <span>Admin</span></span>
      <span v-if="subtitle" class="brand-logo__subtitle">{{ subtitle }}</span>
    </span>
  </div>
</template>

<style scoped lang="less">
.brand-logo {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: #101828;
  line-height: 1;
  user-select: none;
}

.brand-logo__mark {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: var(--logo-size);
  height: var(--logo-size);
  background:
    radial-gradient(circle at 24% 12%, rgba(255, 255, 255, 0.38), transparent 44%),
    linear-gradient(140deg, #3b8dff 0%, #1677ff 48%, #0c5fe6 100%);
  border-radius: calc(var(--logo-size) * 0.29);
  box-shadow:
    0 6px 14px rgba(22, 119, 255, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.22);
}

.brand-logo__mark svg {
  width: 76%;
  height: 76%;
}

.brand-logo__text {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.brand-logo__name {
  font-family: 'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI',
    'PingFang SC', sans-serif;
  font-size: calc(var(--logo-size) * 0.52);
  font-weight: 800;
  letter-spacing: -0.035em;
  white-space: nowrap;
}

.brand-logo__name span {
  font-weight: 500;
  opacity: 0.68;
}

.brand-logo__subtitle {
  color: currentColor;
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.09em;
  opacity: 0.58;
  white-space: nowrap;
}

.brand-logo--light {
  color: #fff;
}

.brand-logo--light .brand-logo__mark {
  box-shadow:
    0 8px 20px rgba(0, 0, 0, 0.26),
    inset 0 1px 0 rgba(255, 255, 255, 0.28);
}
</style>
