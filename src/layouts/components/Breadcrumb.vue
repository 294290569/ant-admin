<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { HomeOutlined } from '@ant-design/icons-vue'
import { usePermissionStore } from '@/stores/permission'
import type { MenuItem } from '@/types'

const route = useRoute()
const permissionStore = usePermissionStore()

function findTrail(nodes: MenuItem[], target: string, trail: MenuItem[] = []): MenuItem[] | null {
  for (const node of nodes) {
    if (node.type === 'menu' && node.path === target) return [...trail, node]
    if (node.children?.length) {
      const found = findTrail(node.children, target, [...trail, node])
      if (found) return found
    }
  }
  return null
}

const crumbs = computed<Array<{ title: string; path?: string }>>(() => {
  if (route.path === '/profile') {
    return [{ title: '个人中心' }]
  }
  const activePath = route.meta.activeMenu || route.path
  const trail = findTrail(permissionStore.menus, activePath) || []
  const result: Array<{ title: string; path?: string }> = trail
    .filter((item) => item.type === 'directory' || item.type === 'menu')
    .map((item) => ({
      title: item.title,
      path: item.type === 'menu' ? item.path : undefined,
    }))
  if (route.meta.activeMenu && route.meta.title && !result.some((item) => item.title === route.meta.title)) {
    result.push({ title: route.meta.title })
  }
  if (!result.length && route.meta.title) {
    result.push({ title: route.meta.title })
  }
  return result
})
</script>

<template>
  <nav class="breadcrumb" aria-label="面包屑导航">
    <router-link to="/" class="breadcrumb__home" aria-label="返回首页">
      <HomeOutlined />
    </router-link>
    <template v-for="(crumb, index) in crumbs" :key="`${crumb.title}-${index}`">
      <span class="breadcrumb__separator">/</span>
      <span
        class="breadcrumb__item"
        :class="{ 'is-current': index === crumbs.length - 1 }"
        :aria-current="index === crumbs.length - 1 ? 'page' : undefined"
      >
        {{ crumb.title }}
      </span>
    </template>
  </nav>
</template>

<style scoped lang="less">
.breadcrumb {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  color: var(--app-text-secondary, #667085);
  font-size: 13px;
  white-space: nowrap;
}

.breadcrumb__home {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  color: var(--app-text-secondary, #667085);
  font-size: 14px;
  border-radius: 7px;
  transition:
    color 0.18s ease,
    background-color 0.18s ease;
}

.breadcrumb__home:hover {
  color: var(--color-primary, #1677ff);
  background: rgba(var(--primary-rgb, 22, 119, 255), 0.07);
}

.breadcrumb__separator {
  color: #cbd3de;
  font-size: 12px;
  user-select: none;
}

.breadcrumb__item {
  overflow: hidden;
  max-width: 180px;
  text-overflow: ellipsis;
}

.breadcrumb__item.is-current {
  color: var(--app-text, #1f2937);
  font-weight: 600;
}

@media (max-width: 767px) {
  .breadcrumb {
    display: none;
  }
}
</style>
