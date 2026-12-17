<script setup lang="ts">
import { computed, type Component } from 'vue'
import {
  ArrowRightOutlined,
  EyeOutlined,
  InfoCircleOutlined,
  MenuOutlined,
  PlusCircleOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
  UnorderedListOutlined,
  UserOutlined,
} from '@ant-design/icons-vue'
import { useAuthStore } from '@/stores/auth'
import { isReadOnly } from '../utils/permission'
import SectionCard from './SectionCard.vue'

interface QuickAction {
  key: string
  title: string
  desc: string
  icon: Component
  to: string
  tone: 'primary' | 'teal' | 'violet' | 'amber' | 'rose' | 'slate'
  /** 未配置权限的入口（如个人中心）对所有登录用户可见 */
  permission?: string
}

const ACTIONS: QuickAction[] = [
  {
    key: 'order-create',
    title: '新增订单',
    desc: '快速录入一笔新订单',
    icon: PlusCircleOutlined,
    to: '/business/form',
    tone: 'primary',
    permission: 'business:order:add',
  },
  {
    key: 'order-list',
    title: '订单管理',
    desc: '查询与跟进订单',
    icon: UnorderedListOutlined,
    to: '/business/order',
    tone: 'teal',
    permission: 'business:order:list',
  },
  {
    key: 'user-list',
    title: '用户管理',
    desc: '维护成员与账号',
    icon: TeamOutlined,
    to: '/system/user',
    tone: 'violet',
    permission: 'system:user:list',
  },
  {
    key: 'role-list',
    title: '角色权限',
    desc: '配置菜单与操作权限',
    icon: SafetyCertificateOutlined,
    to: '/system/role',
    tone: 'amber',
    permission: 'system:role:list',
  },
  {
    key: 'menu-list',
    title: '菜单配置',
    desc: '管理导航与页面',
    icon: MenuOutlined,
    to: '/system/menu',
    tone: 'rose',
    permission: 'system:menu:list',
  },
  {
    key: 'profile',
    title: '个人中心',
    desc: '资料与账号安全',
    icon: UserOutlined,
    to: '/profile',
    tone: 'slate',
  },
]

const authStore = useAuthStore()

/** 仅展示当前账号有权限访问的入口，viewer 等只读角色不会看到越权入口 */
const visibleActions = computed(() =>
  ACTIONS.filter((action) => !action.permission || authStore.hasPermission(action.permission)),
)

const readOnly = computed(() => isReadOnly((code) => authStore.hasPermission(code)))
</script>

<template>
  <SectionCard class="quick-actions" title="快捷入口" subtitle="常用功能直达">
    <div class="quick-grid">
      <router-link
        v-for="action in visibleActions"
        :key="action.key"
        :to="action.to"
        class="quick-action"
        :class="`quick-action--${action.tone}`"
      >
        <span class="quick-action__icon" aria-hidden="true">
          <component :is="action.icon" />
        </span>
        <span class="quick-action__body">
          <span class="quick-action__title">{{ action.title }}</span>
          <span class="quick-action__desc">{{ action.desc }}</span>
        </span>
        <ArrowRightOutlined class="quick-action__arrow" aria-hidden="true" />
      </router-link>
    </div>

    <div v-if="readOnly" class="quick-readonly">
      <span class="quick-readonly__icon" aria-hidden="true">
        <EyeOutlined />
      </span>
      <div class="quick-readonly__text">
        <strong>只读视角</strong>
        <p>当前账号仅开放查看类入口，新增与编辑等操作入口已隐藏。</p>
      </div>
    </div>

    <p class="quick-foot">
      <InfoCircleOutlined aria-hidden="true" />
      <span>入口按当前账号权限自动显示，无权限的功能不会出现</span>
    </p>
  </SectionCard>
</template>

<style scoped lang="less">
.quick-grid {
  display: grid;
  flex: 1;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-content: start;
  gap: 10px;
}

.quick-action {
  --qa-color: var(--color-primary, #1677ff);
  --qa-rgb: var(--primary-rgb, 22, 119, 255);
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
  padding: 12px;
  border: 1px solid var(--app-border-light, #eef1f5);
  border-radius: 12px;
  background: #ffffff;
  color: inherit;
  text-decoration: none;
  transition:
    border-color 0.18s ease,
    background-color 0.18s ease,
    box-shadow 0.18s ease,
    transform 0.18s ease;
}

.quick-action:hover {
  transform: translateY(-1px);
  border-color: rgba(var(--qa-rgb), 0.32);
  background: rgba(var(--qa-rgb), 0.035);
  box-shadow: 0 8px 20px rgba(var(--qa-rgb), 0.1);
  color: inherit;
}

.quick-action:focus-visible {
  outline: 2px solid rgba(var(--qa-rgb), 0.45);
  outline-offset: 2px;
}

.quick-action--primary {
  --qa-color: var(--color-primary, #1677ff);
  --qa-rgb: var(--primary-rgb, 22, 119, 255);
}

.quick-action--teal {
  --qa-color: #0d9488;
  --qa-rgb: 13, 148, 136;
}

.quick-action--violet {
  --qa-color: #7c3aed;
  --qa-rgb: 124, 58, 237;
}

.quick-action--amber {
  --qa-color: #c2740a;
  --qa-rgb: 194, 116, 10;
}

.quick-action--rose {
  --qa-color: #e11d48;
  --qa-rgb: 225, 29, 72;
}

.quick-action--slate {
  --qa-color: #475467;
  --qa-rgb: 71, 84, 103;
}

.quick-action__icon {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: rgba(var(--qa-rgb), 0.1);
  color: var(--qa-color);
  font-size: 17px;
  transition: transform 0.18s ease;
}

.quick-action:hover .quick-action__icon {
  transform: scale(1.05);
}

.quick-action__body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.quick-action__title {
  color: var(--app-text, #1f2937);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.45;
  white-space: nowrap;
}

.quick-action__desc {
  overflow: hidden;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 11px;
  line-height: 1.5;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.quick-action__arrow {
  position: absolute;
  top: 14px;
  right: 12px;
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 10px;
  opacity: 0;
  transition:
    opacity 0.18s ease,
    transform 0.18s ease,
    color 0.18s ease;
}

.quick-action:hover .quick-action__arrow {
  color: var(--qa-color);
  opacity: 1;
  transform: translateX(2px);
}

.quick-readonly {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin-top: 12px;
  padding: 10px 11px;
  border: 1px dashed #fde9b8;
  border-radius: 10px;
  background: #fffaeb;
}

.quick-readonly__icon {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 8px;
  background: rgba(217, 119, 6, 0.12);
  color: #b54708;
  font-size: 13px;
}

.quick-readonly__text {
  min-width: 0;
}

.quick-readonly__text strong {
  display: block;
  color: #b54708;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.5;
}

.quick-readonly__text p {
  margin: 1px 0 0;
  color: #a15c10;
  font-size: 11.5px;
  line-height: 1.55;
}

.quick-foot {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin: 14px 0 0;
  padding-top: 11px;
  border-top: 1px dashed var(--app-border-light, #eef1f5);
  color: var(--app-text-tertiary, #98a2b3);
  font-size: 11.5px;
  line-height: 1.55;
}

.quick-foot :deep(.anticon) {
  flex: 0 0 auto;
  margin-top: 2px;
  font-size: 12px;
}

/* 整行展示时改为 3 列横向卡片，信息更舒展 */
@media (max-width: 1340px) {
  .quick-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .quick-action {
    flex-direction: row;
    align-items: center;
    gap: 10px;
  }

  .quick-action__body {
    flex: 1;
    padding-right: 14px;
  }

  .quick-action__arrow {
    top: 50%;
    right: 12px;
    opacity: 1;
    transform: translateY(-50%);
  }

  .quick-action:hover .quick-action__arrow {
    transform: translateY(-50%) translateX(2px);
  }
}

@media (max-width: 767px) {
  .quick-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .quick-action {
    padding: 11px;
  }
}

@media (max-width: 420px) {
  .quick-action {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }

  .quick-action__body {
    padding-right: 0;
  }

  .quick-action__arrow {
    top: 12px;
    right: 10px;
    transform: none;
  }

  .quick-action:hover .quick-action__arrow {
    transform: translateX(2px);
  }
}
</style>
