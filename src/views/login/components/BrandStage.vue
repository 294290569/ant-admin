<script setup lang="ts">
import BrandLogo from '@/components/BrandLogo/index.vue'
import { APP_VERSION } from '@/config/app'
import ConsolePreview from './ConsolePreview.vue'

const FEATURE_TAGS = ['按钮级权限', '主题定制', '开箱即用']
</script>

<template>
  <aside class="brand-stage" aria-label="Ant Admin 品牌介绍">
    <span class="brand-stage__grid" aria-hidden="true"></span>
    <span class="brand-stage__glow brand-stage__glow--primary" aria-hidden="true"></span>
    <span class="brand-stage__glow brand-stage__glow--cyan" aria-hidden="true"></span>
    <span class="brand-stage__orbit" aria-hidden="true"></span>
    <span class="brand-stage__cross brand-stage__cross--a" aria-hidden="true">+</span>
    <span class="brand-stage__cross brand-stage__cross--b" aria-hidden="true">+</span>
    <span class="brand-stage__noise" aria-hidden="true"></span>

    <header class="stage-top">
      <BrandLogo :size="40" subtitle="企业级中后台框架" light />
      <span class="stage-version">
        <i aria-hidden="true"></i>
        {{ APP_VERSION }}
      </span>
    </header>

    <div class="stage-main">
      <div class="stage-copy">
        <p class="stage-eyebrow">
          <span class="stage-eyebrow__line" aria-hidden="true"></span>
          Ant Admin · Enterprise Workspace
        </p>
        <p class="stage-title">
          <span class="stage-title__line">让中后台开发，</span>
          <span class="stage-title__line">
            回归<span class="stage-title__accent">简单</span><span class="stage-title__period">。</span>
          </span>
        </p>
        <p class="stage-lead">
          从动态权限、菜单编排到数据洞察，<br />
          把通用的复杂留给我们，把专注还给业务。
        </p>
        <ul class="stage-tags">
          <li v-for="tag in FEATURE_TAGS" :key="tag" class="stage-tag">
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <circle cx="8" cy="8" r="6.2" stroke="currentColor" stroke-opacity="0.32" />
              <path
                d="M5.3 8.2 7.15 10l3.5-4.1"
                stroke="currentColor"
                stroke-width="1.35"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            {{ tag }}
          </li>
        </ul>
      </div>

      <div class="stage-visual">
        <ConsolePreview />
      </div>
    </div>

    <footer class="stage-foot">
      <span>Vue 3 · Ant Design Vue 4 · TypeScript</span>
      <span class="stage-foot__motto">以匠心，打磨每一次交互</span>
    </footer>
  </aside>
</template>

<style scoped lang="less">
.brand-stage {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: calc(100vh - 32px);
  min-height: calc(100svh - 32px);
  padding: clamp(28px, 2.8vw, 44px) clamp(28px, 3.4vw, 54px) 26px;
  overflow: hidden;
  isolation: isolate;
  border-radius: 28px;
  background: linear-gradient(155deg, #071428 0%, #0a1d38 44%, #08192f 70%, #050f1f 100%);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.07),
    0 36px 80px -48px rgba(2, 8, 23, 0.7);
  color: #fff;
  font-family: var(--login-font, -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC',
      'Hiragino Sans GB', 'Microsoft YaHei', sans-serif);
  -webkit-font-smoothing: antialiased;
  box-sizing: border-box;
}

/* ---------- 背景层 ---------- */
.brand-stage__grid {
  position: absolute;
  z-index: 0;
  inset: 0;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.05) 1px, transparent 1px);
  background-position: center top;
  background-size: 44px 44px;
  -webkit-mask-image: radial-gradient(
    92% 88% at 74% 4%,
    #000 0%,
    rgba(0, 0, 0, 0.55) 38%,
    transparent 78%
  );
  mask-image: radial-gradient(92% 88% at 74% 4%, #000 0%, rgba(0, 0, 0, 0.55) 38%, transparent 78%);
  pointer-events: none;
}

.brand-stage__glow {
  position: absolute;
  z-index: 0;
  border-radius: 50%;
  pointer-events: none;
}

.brand-stage__glow--primary {
  top: -280px;
  right: -200px;
  width: 720px;
  height: 720px;
  background: radial-gradient(
    circle at center,
    rgba(var(--primary-rgb, 22, 119, 255), 0.58) 0%,
    rgba(var(--primary-rgb, 22, 119, 255), 0.2) 36%,
    transparent 66%
  );
  filter: blur(26px);
}

.brand-stage__glow--cyan {
  bottom: -340px;
  left: -240px;
  width: 700px;
  height: 700px;
  background: radial-gradient(
    circle at center,
    rgba(34, 211, 238, 0.2) 0%,
    rgba(56, 132, 255, 0.1) 38%,
    transparent 68%
  );
  filter: blur(18px);
}

.brand-stage__orbit {
  position: absolute;
  z-index: 0;
  top: -200px;
  right: -170px;
  width: 580px;
  height: 580px;
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: 50%;
  pointer-events: none;
  animation: orbitSpin 52s linear infinite;
}

.brand-stage__orbit::before {
  position: absolute;
  inset: 68px;
  border: 1px dashed rgba(255, 255, 255, 0.11);
  border-radius: 50%;
  content: '';
}

.brand-stage__orbit::after {
  position: absolute;
  top: 50%;
  left: -3px;
  width: 6px;
  height: 6px;
  margin-top: -3px;
  border-radius: 50%;
  background: #86bcff;
  box-shadow: 0 0 14px 3px rgba(103, 168, 255, 0.78);
  content: '';
}

.brand-stage__cross {
  position: absolute;
  z-index: 0;
  color: rgba(190, 217, 255, 0.2);
  font-family: var(--login-mono, 'SFMono-Regular', Menlo, Consolas, monospace);
  font-size: 14px;
  font-weight: 300;
  line-height: 1;
  pointer-events: none;
  user-select: none;
}

.brand-stage__cross--a {
  top: 16%;
  left: 52%;
}

.brand-stage__cross--b {
  right: 7%;
  bottom: 26%;
}

.brand-stage__noise {
  position: absolute;
  z-index: 0;
  inset: 0;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  opacity: 0.15;
  mix-blend-mode: soft-light;
  pointer-events: none;
}

/* ---------- 顶栏 ---------- */
.stage-top {
  position: relative;
  z-index: 4;
  display: flex;
  gap: 16px;
  align-items: center;
  justify-content: space-between;
}

.stage-version {
  display: inline-flex;
  flex: 0 0 auto;
  gap: 7px;
  align-items: center;
  padding: 5px 11px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.05);
  color: rgba(230, 241, 255, 0.68);
  font-family: var(--login-mono, 'SFMono-Regular', 'SF Mono', Menlo, Consolas, monospace);
  font-size: 10px;
  letter-spacing: 0.06em;
  line-height: 1.5;
  backdrop-filter: blur(8px);
}

.stage-version i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #6ee7b7;
  box-shadow: 0 0 0 3px rgba(110, 231, 183, 0.14);
}

/* ---------- 文案 ---------- */
.stage-main {
  position: relative;
  z-index: 2;
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: center;
  max-width: 620px;
  padding: clamp(10px, 2.4vh, 26px) 0 clamp(20px, 2.6vh, 24px);
}

.stage-eyebrow {
  display: flex;
  gap: 10px;
  align-items: center;
  margin: 0 0 clamp(12px, 1.9vh, 18px);
  color: rgba(188, 214, 250, 0.62);
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.19em;
  line-height: 1.5;
  text-transform: uppercase;
}

.stage-eyebrow__line {
  display: inline-block;
  width: 22px;
  height: 1px;
  background: linear-gradient(90deg, #8fc3ff, rgba(143, 195, 255, 0));
  background: linear-gradient(
    90deg,
    color-mix(in srgb, rgb(var(--primary-rgb, 22, 119, 255)) 62%, #ffffff),
    rgba(var(--primary-rgb, 22, 119, 255), 0)
  );
  box-shadow: 0 0 8px rgba(120, 180, 255, 0.8);
}

.stage-title {
  margin: 0;
  color: #f5f9ff;
  font-size: clamp(38px, min(4.35vw, 7vh), 62px);
  font-weight: 600;
  letter-spacing: -0.016em;
  line-height: 1.17;
}

.stage-title__line {
  display: block;
  white-space: nowrap;
}

.stage-title__accent {
  background: linear-gradient(104deg, #8cc4ff 0%, #cfe6ff 46%, #ffffff 88%);
  background: linear-gradient(
    104deg,
    color-mix(in srgb, rgb(var(--primary-rgb, 22, 119, 255)) 58%, #ffffff) 0%,
    #cfe6ff 46%,
    #ffffff 88%
  );
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 6px 26px rgba(80, 150, 255, 0.28));
}

.stage-title__period {
  color: #7ab6ff;
  color: color-mix(in srgb, rgb(var(--primary-rgb, 22, 119, 255)) 55%, #ffffff);
}

.stage-lead {
  max-width: 470px;
  margin: clamp(12px, 2vh, 22px) 0 0;
  color: rgba(208, 225, 249, 0.68);
  font-size: clamp(13.5px, 1.06vw, 15px);
  letter-spacing: 0.012em;
  line-height: 1.9;
}

.stage-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: clamp(16px, 2.7vh, 28px) 0 0;
  padding: 0;
  list-style: none;
}

.stage-tag {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  height: 30px;
  padding: 0 12px 0 9px;
  border: 1px solid rgba(255, 255, 255, 0.11);
  border-radius: 999px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.085), rgba(255, 255, 255, 0.03));
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.07);
  color: rgba(225, 238, 255, 0.85);
  font-size: 11.5px;
  font-weight: 500;
  letter-spacing: 0.03em;
  line-height: 1;
  white-space: nowrap;
  backdrop-filter: blur(8px);
}

.stage-tag svg {
  flex: none;
  width: 14px;
  height: 14px;
  color: #8bc2ff;
  color: color-mix(in srgb, rgb(var(--primary-rgb, 22, 119, 255)) 55%, #ffffff);
}

/* ---------- 迷你控制台 ---------- */
.stage-visual {
  position: relative;
  width: 100%;
  max-width: 570px;
  margin-top: clamp(18px, 3.2vh, 34px);
}

/* ---------- 入场动效 ---------- */
.stage-eyebrow,
.stage-title,
.stage-lead,
.stage-tags,
.stage-visual {
  animation: stageRise 0.85s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.stage-eyebrow {
  animation-delay: 0.05s;
}

.stage-title {
  animation-delay: 0.13s;
}

.stage-lead {
  animation-delay: 0.22s;
}

.stage-tags {
  animation-delay: 0.3s;
}

.stage-visual {
  animation-delay: 0.38s;
}

/* ---------- 底栏 ---------- */
.stage-foot {
  position: relative;
  z-index: 4;
  display: flex;
  gap: 16px;
  align-items: center;
  justify-content: space-between;
  color: rgba(176, 201, 236, 0.42);
  font-size: 10.5px;
  letter-spacing: 0.05em;
  line-height: 1.6;
}

.stage-foot__motto {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  color: rgba(176, 201, 236, 0.33);
  white-space: nowrap;
}

.stage-foot__motto::before {
  width: 14px;
  height: 1px;
  background: rgba(176, 201, 236, 0.3);
  content: '';
}

@keyframes orbitSpin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes stageRise {
  from {
    opacity: 0;
    transform: translateY(16px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (max-width: 1180px) {
  .stage-foot__motto {
    display: none;
  }
}

@media (min-width: 961px) and (max-height: 800px) {
  .stage-foot {
    display: none;
  }

  .stage-main {
    padding-top: 8px;
    padding-bottom: 8px;
  }
}

@media (min-width: 961px) and (max-height: 740px) {
  .brand-stage {
    padding-top: 24px;
    padding-bottom: 18px;
  }

  .stage-title {
    font-size: clamp(34px, min(4.35vw, 6.2vh), 52px);
  }

  .stage-eyebrow {
    margin-bottom: 8px;
  }

  .stage-lead {
    margin-top: 10px;
  }

  .stage-tags {
    margin-top: 12px;
  }

  .stage-visual {
    margin-top: 14px;
  }
}

@media (max-width: 960px) {
  .brand-stage {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .brand-stage__orbit {
    animation: none;
  }

  .stage-eyebrow,
  .stage-title,
  .stage-lead,
  .stage-tags,
  .stage-visual {
    animation: none;
    opacity: 1;
    transform: none;
  }
}
</style>
