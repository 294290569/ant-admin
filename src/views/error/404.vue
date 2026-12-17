<script setup lang="ts">
import { useRouter } from 'vue-router'
import { ArrowLeftOutlined, HomeOutlined } from '@ant-design/icons-vue'
import BrandLogo from '@/components/BrandLogo/index.vue'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()

function goHome(): void {
  void router.replace('/')
}

function goBack(): void {
  if (window.history.length > 1) {
    router.back()
  } else {
    goHome()
  }
}
</script>

<template>
  <div class="not-found">
    <div class="not-found__bg">
      <span class="not-found__orb not-found__orb--one" />
      <span class="not-found__orb not-found__orb--two" />
      <span class="not-found__grid" />
    </div>

    <header class="not-found__header">
      <router-link to="/" class="not-found__brand" aria-label="Ant Admin 首页">
        <BrandLogo :size="34" />
      </router-link>
      <span class="not-found__badge">404 · PAGE NOT FOUND</span>
    </header>

    <main class="not-found__main">
      <div class="not-found__code-wrap" aria-hidden="true">
        <span class="not-found__code">4</span>
        <span class="not-found__planet">
          <span class="not-found__planet-ring" />
          <span class="not-found__planet-core">
            <svg viewBox="0 0 60 60" fill="none">
              <path
                d="M18 43L30 15L42 43M23.7 34.4H36.3"
                stroke="white"
                stroke-width="4.4"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <circle cx="45" cy="15" r="3.5" fill="#A8D1FF" />
            </svg>
          </span>
        </span>
        <span class="not-found__code">4</span>
      </div>

      <div class="not-found__copy">
        <h1>这片页面暂时走丢了</h1>
        <p>
          你访问的页面不存在、已被移动，或者当前账号暂时没有访问权限。<br />
          可以返回工作台，或检查菜单权限后再试一次。
        </p>
        <div class="not-found__actions">
          <a-button type="primary" size="large" @click="goHome">
            <template #icon><HomeOutlined /></template>
            {{ authStore.isLoggedIn ? '返回工作台' : '前往登录' }}
          </a-button>
          <a-button size="large" @click="goBack">
            <template #icon><ArrowLeftOutlined /></template>
            返回上一页
          </a-button>
        </div>
      </div>
    </main>

    <footer class="not-found__footer">
      <span>Ant Admin · 企业级中后台框架</span>
      <span class="not-found__footer-dot" />
      <span>如果问题持续出现，请联系系统管理员</span>
    </footer>
  </div>
</template>

<style scoped lang="less">
.not-found {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  padding: 28px 40px 24px;
  overflow: hidden;
  background:
    radial-gradient(900px 520px at 78% 18%, rgba(var(--primary-rgb), 0.11), transparent 68%),
    linear-gradient(180deg, #fbfcfe 0%, #f3f6fb 100%);
}

.not-found__bg {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.not-found__grid {
  position: absolute;
  inset: 0;
  opacity: 0.46;
  background-image:
    linear-gradient(rgba(148, 163, 184, 0.16) 1px, transparent 1px),
    linear-gradient(90deg, rgba(148, 163, 184, 0.16) 1px, transparent 1px);
  background-size: 46px 46px;
  mask-image: radial-gradient(ellipse at 50% 45%, #000 0%, transparent 72%);
}

.not-found__orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(4px);
}

.not-found__orb--one {
  top: 8%;
  right: 10%;
  width: 320px;
  height: 320px;
  background: rgba(var(--primary-rgb), 0.07);
}

.not-found__orb--two {
  bottom: 2%;
  left: 4%;
  width: 260px;
  height: 260px;
  background: rgba(124, 58, 237, 0.05);
}

.not-found__header {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  max-width: 1180px;
  margin: 0 auto;
}

.not-found__brand {
  display: inline-flex;
}

.not-found__badge {
  padding: 5px 12px;
  color: #667085;
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.12em;
  background: rgba(255, 255, 255, 0.7);
  border: 1px solid rgba(228, 231, 236, 0.9);
  border-radius: 999px;
  backdrop-filter: blur(8px);
}

.not-found__main {
  position: relative;
  z-index: 1;
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  max-width: 1180px;
  margin: 0 auto;
  padding: 36px 0 28px;
  text-align: center;
}

.not-found__code-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  user-select: none;
}

.not-found__code {
  color: #0e2a57;
  font-family: 'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  font-size: clamp(112px, 17vw, 190px);
  font-weight: 800;
  letter-spacing: -0.06em;
  line-height: 1;
  text-shadow: 0 18px 46px rgba(16, 42, 86, 0.12);
}

.not-found__planet {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: clamp(96px, 12vw, 142px);
  height: clamp(96px, 12vw, 142px);
  margin: 0 8px;
}

.not-found__planet-core {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 78%;
  height: 78%;
  background:
    radial-gradient(circle at 30% 16%, rgba(255, 255, 255, 0.36), transparent 44%),
    linear-gradient(140deg, #3b8dff 0%, #1677ff 48%, #0c5fe6 100%);
  border-radius: 34%;
  box-shadow:
    0 26px 48px rgba(22, 119, 255, 0.3),
    inset 0 2px 0 rgba(255, 255, 255, 0.25);
  transform: rotate(-8deg);
  animation: float 5s ease-in-out infinite;
}

.not-found__planet-core svg {
  width: 68%;
  height: 68%;
}

.not-found__planet-ring {
  position: absolute;
  inset: -5%;
  border: 1.5px dashed rgba(var(--primary-rgb), 0.36);
  border-radius: 48%;
  transform: rotate(28deg);
  animation: spin 26s linear infinite;
}

@keyframes float {
  0%,
  100% {
    transform: rotate(-8deg) translateY(0);
  }
  50% {
    transform: rotate(-4deg) translateY(-10px);
  }
}

@keyframes spin {
  to {
    transform: rotate(388deg);
  }
}

.not-found__copy {
  max-width: 560px;
  margin-top: 8px;
}

.not-found__copy h1 {
  margin: 0;
  color: #101828;
  font-size: clamp(22px, 2.6vw, 30px);
  font-weight: 700;
  letter-spacing: -0.025em;
  line-height: 1.35;
}

.not-found__copy p {
  margin: 12px 0 0;
  color: #667085;
  font-size: 13.5px;
  line-height: 1.85;
}

.not-found__actions {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 26px;
}

.not-found__footer {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 9px;
  color: #98a2b3;
  font-size: 11.5px;
}

.not-found__footer-dot {
  width: 3px;
  height: 3px;
  background: #cbd5e1;
  border-radius: 50%;
}

@media (max-width: 767px) {
  .not-found {
    padding: 20px 18px 18px;
  }

  .not-found__badge {
    display: none;
  }

  .not-found__main {
    padding: 24px 0;
  }

  .not-found__code-wrap {
    transform: scale(0.88);
  }

  .not-found__copy p br {
    display: none;
  }

  .not-found__footer {
    font-size: 10.5px;
  }
}
</style>
