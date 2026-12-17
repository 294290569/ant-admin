<script setup lang="ts">
defineProps<{
  title: string
  subtitle?: string
}>()
</script>

<template>
  <section class="section-card panel">
    <header class="section-card__head">
      <div class="section-card__heading">
        <h2 class="section-card__title">{{ title }}</h2>
        <p v-if="subtitle" class="section-card__subtitle">{{ subtitle }}</p>
      </div>
      <div v-if="$slots.extra" class="section-card__extra">
        <slot name="extra" />
      </div>
    </header>
    <div class="section-card__body">
      <slot />
    </div>
  </section>
</template>

<style scoped lang="less">
.section-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-width: 0;
  padding: 20px 22px;
}

.section-card__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px 16px;
  margin-bottom: 16px;
}

.section-card__heading {
  min-width: 0;
}

.section-card__title {
  margin: 0;
  color: var(--app-text-strong, #101828);
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.01em;
  line-height: 1.4;
}

.section-card__subtitle {
  margin: 4px 0 0;
  color: var(--app-text-secondary, #667085);
  font-size: 12.5px;
  line-height: 1.5;
}

.section-card__extra {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  min-height: 24px;
  flex: 0 0 auto;
}

.section-card__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  min-width: 0;
}

@media (max-width: 767px) {
  .section-card {
    padding: 16px;
  }

  .section-card__head {
    margin-bottom: 14px;
  }

  .section-card__title {
    font-size: 15px;
  }
}
</style>
