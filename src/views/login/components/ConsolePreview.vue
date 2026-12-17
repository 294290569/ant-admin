<script setup lang="ts">
import type { Component } from 'vue'
import {
  AppstoreOutlined,
  ArrowUpOutlined,
  LineChartOutlined,
  LockOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
  ShoppingOutlined,
  TeamOutlined,
} from '@ant-design/icons-vue'
import BrandLogo from '@/components/BrandLogo/index.vue'

interface ChartPoint {
  x: number
  y: number
}

interface KpiItem {
  label: string
  value: string
  trend: string
}

interface NavItem {
  label: string
  icon: Component
  active?: boolean
}

const RAIL_ITEMS: NavItem[] = [
  { label: '总览', icon: AppstoreOutlined, active: true },
  { label: '趋势', icon: LineChartOutlined },
  { label: '订单', icon: ShoppingOutlined },
  { label: '客户', icon: TeamOutlined },
  { label: '设置', icon: SettingOutlined },
]

const KPIS: KpiItem[] = [
  { label: '成交额', value: '¥128,640', trend: '12.8%' },
  { label: '订单量', value: '1,286', trend: '8.2%' },
  { label: '访客数', value: '3,042', trend: '5.6%' },
]

const CHART_POINTS: ChartPoint[] = [
  { x: 0, y: 82 },
  { x: 50, y: 66 },
  { x: 98, y: 73 },
  { x: 146, y: 48 },
  { x: 194, y: 58 },
  { x: 240, y: 28 },
  { x: 300, y: 40 },
]

/** 使用 Catmull-Rom 转三次贝塞尔，生成平滑的收入趋势线 */
function buildSmoothPath(points: ChartPoint[]): string {
  const first = points[0]
  if (!first) return ''
  let d = `M${first.x},${first.y}`
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] ?? points[i]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2] ?? p2
    if (!p1 || !p2) continue
    const cp1x = p1.x + (p2.x - p0.x) / 6
    const cp1y = p1.y + (p2.y - p0.y) / 6
    const cp2x = p2.x - (p3.x - p1.x) / 6
    const cp2y = p2.y - (p3.y - p1.y) / 6
    d += ` C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x},${p2.y}`
  }
  return d
}

const CHART_LINE = buildSmoothPath(CHART_POINTS)
const CHART_AREA = `${CHART_LINE} L300 100 L0 100 Z`
const FOCUS_POINT = CHART_POINTS[3] ?? { x: 146, y: 48 }
const FOCUS_STYLE = {
  left: `${((FOCUS_POINT.x / 300) * 100).toFixed(2)}%`,
  top: `${FOCUS_POINT.y}%`,
}

const DONUT_RADIUS = 32
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS
const DONUT_GAP = 5

const CHANNELS = [
  { label: '线上商城', percentage: 46, color: '#5b9dff' },
  { label: '门店', percentage: 32, color: '#2dd4bf' },
  { label: '分销', percentage: 22, color: '#a78bfa' },
]

let donutCursor = 0
const DONUT_SEGMENTS = CHANNELS.map((channel) => {
  const start = donutCursor
  donutCursor += (channel.percentage / 100) * DONUT_CIRCUMFERENCE
  const length = (channel.percentage / 100) * DONUT_CIRCUMFERENCE
  return {
    ...channel,
    dasharray: `${Math.max(0, length - DONUT_GAP).toFixed(2)} ${DONUT_CIRCUMFERENCE.toFixed(2)}`,
    dashoffset: `${(-(start + DONUT_GAP / 2)).toFixed(2)}`,
  }
})
</script>

<template>
  <div class="console-wrap" aria-hidden="true">
    <div class="console">
      <div class="console__bar">
        <span class="console__dots"><i></i><i></i><i></i></span>
        <span class="console__path">
          <LockOutlined />
          <span>ant-admin / workspace / dashboard</span>
        </span>
      </div>

      <div class="console__body">
        <aside class="console__rail">
          <span class="rail-logo">
            <BrandLogo :size="21" :show-text="false" light />
          </span>
          <span
            v-for="item in RAIL_ITEMS"
            :key="item.label"
            class="rail-item"
            :class="{ 'is-active': item.active }"
          >
            <component :is="item.icon" />
          </span>
          <span class="rail-avatar">A</span>
        </aside>

        <div class="console__main">
          <div class="console__head">
            <div class="console__headline">
              <h3 class="console__title">运营总览</h3>
              <span class="console__live"><i></i>实时</span>
            </div>
            <span class="console__range">
              <span class="is-active">7 天</span>
              <span>30 天</span>
            </span>
          </div>

          <div class="kpis">
            <div v-for="kpi in KPIS" :key="kpi.label" class="kpi">
              <div class="kpi__top">
                <span class="kpi__label">{{ kpi.label }}</span>
                <span class="kpi__trend"><ArrowUpOutlined />{{ kpi.trend }}</span>
              </div>
              <div class="kpi__value">{{ kpi.value }}</div>
            </div>
          </div>

          <div class="console__grid">
            <div class="console-panel chart">
              <div class="console-panel__head">
                <span class="console-panel__title">收入趋势</span>
                <span class="console-panel__legend"><i></i>本周</span>
              </div>
              <div class="chart__canvas">
                <svg
                  class="chart__svg"
                  viewBox="0 0 300 100"
                  preserveAspectRatio="none"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <linearGradient id="loginChartStroke" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stop-color="#5b9dff" stop-opacity="0.4" />
                      <stop offset="55%" stop-color="#74b3ff" />
                      <stop offset="100%" stop-color="#b3e3ff" />
                    </linearGradient>
                    <linearGradient id="loginChartFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stop-color="#4f9bff" stop-opacity="0.4" />
                      <stop offset="100%" stop-color="#4f9bff" stop-opacity="0" />
                    </linearGradient>
                  </defs>
                  <line x1="0" y1="22" x2="300" y2="22" class="chart__grid-line" />
                  <line x1="0" y1="50" x2="300" y2="50" class="chart__grid-line" />
                  <line x1="0" y1="78" x2="300" y2="78" class="chart__grid-line" />
                  <path :d="CHART_AREA" class="chart__area" fill="url(#loginChartFill)" />
                  <line
                    x1="146"
                    y1="48"
                    x2="146"
                    y2="100"
                    stroke="rgba(255,255,255,0.22)"
                    stroke-width="1"
                    stroke-dasharray="2 3"
                    vector-effect="non-scaling-stroke"
                  />
                  <path :d="CHART_LINE" class="chart__line" />
                </svg>
                <span class="chart__marker" :style="FOCUS_STYLE"></span>
                <span class="chart__tip" :style="FOCUS_STYLE">
                  <span class="chart__tip-day">周四</span>
                  <strong class="chart__tip-value">¥24,860</strong>
                </span>
              </div>
            </div>

            <div class="console-panel donut">
              <div class="console-panel__head">
                <span class="console-panel__title">渠道占比</span>
              </div>
              <div class="donut__body">
                <div class="donut__ring">
                  <svg viewBox="0 0 88 88" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle
                      cx="44"
                      cy="44"
                      r="32"
                      stroke="rgba(255,255,255,0.08)"
                      stroke-width="8"
                    />
                    <circle
                      v-for="segment in DONUT_SEGMENTS"
                      :key="segment.label"
                      cx="44"
                      cy="44"
                      r="32"
                      :stroke="segment.color"
                      stroke-width="8"
                      stroke-linecap="round"
                      :stroke-dasharray="segment.dasharray"
                      :stroke-dashoffset="segment.dashoffset"
                      transform="rotate(-90 44 44)"
                    />
                  </svg>
                  <span class="donut__center">
                    <b>1,286</b>
                    <i>订单</i>
                  </span>
                </div>
                <ul class="donut__legend">
                  <li v-for="channel in CHANNELS" :key="channel.label">
                    <i :style="{ background: channel.color }"></i>
                    <span>{{ channel.label }}</span>
                    <b>{{ channel.percentage }}%</b>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="console-float console-float--rbac">
      <span class="console-float__icon console-float__icon--green">
        <SafetyCertificateOutlined />
      </span>
      <span class="console-float__text">
        <strong>权限校验通过</strong>
        <small>RBAC · 24 项权限点</small>
      </span>
    </div>

    <div class="console-float console-float--order">
      <span class="console-float__icon console-float__icon--blue">
        <ShoppingOutlined />
      </span>
      <span class="console-float__text">
        <strong>新订单已创建</strong>
        <small>#AD-2086 · ¥1,286.00</small>
      </span>
    </div>
  </div>
</template>

<style scoped lang="less">
.console-wrap {
  position: relative;
  width: 100%;
  max-width: 540px;
  font-family: var(--login-font, -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC',
      'Hiragino Sans GB', 'Microsoft YaHei', sans-serif);
  -webkit-font-smoothing: antialiased;
}

.console-wrap::before {
  position: absolute;
  z-index: 0;
  top: 14%;
  right: 8%;
  bottom: -4%;
  left: 8%;
  border-radius: 40px;
  background: radial-gradient(
    60% 65% at 50% 50%,
    rgba(var(--primary-rgb, 22, 119, 255), 0.48),
    transparent 72%
  );
  filter: blur(42px);
  opacity: 0.72;
  pointer-events: none;
  content: '';
}

.console {
  position: relative;
  z-index: 1;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.13);
  border-radius: 16px;
  background: linear-gradient(
    158deg,
    rgba(26, 48, 82, 0.92) 0%,
    rgba(11, 26, 49, 0.95) 46%,
    rgba(7, 18, 36, 0.97) 100%
  );
  box-shadow:
    0 34px 70px -28px rgba(0, 0, 0, 0.7),
    0 12px 24px -16px rgba(0, 0, 0, 0.5),
    inset 0 1px 0 rgba(255, 255, 255, 0.14);
  box-sizing: border-box;
}

/* ---------- 窗口顶栏 ---------- */
.console__bar {
  display: flex;
  gap: 10px;
  align-items: center;
  height: 32px;
  padding: 0 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.07);
  background: rgba(255, 255, 255, 0.025);
}

.console__dots {
  display: inline-flex;
  flex: 0 0 auto;
  gap: 5px;
}

.console__dots i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  opacity: 0.82;
}

.console__dots i:nth-child(1) {
  background: #ff7a70;
}

.console__dots i:nth-child(2) {
  background: #fbbf24;
}

.console__dots i:nth-child(3) {
  background: #34d399;
}

.console__path {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  margin-right: auto;
  color: rgba(198, 220, 250, 0.42);
  font-family: var(--login-mono, 'SFMono-Regular', 'SF Mono', Menlo, Consolas, monospace);
  font-size: 9px;
  letter-spacing: 0.01em;
  line-height: 1;
  white-space: nowrap;
}

.console__path .anticon {
  font-size: 8px;
}

/* ---------- 主体 ---------- */
.console__body {
  display: flex;
  align-items: stretch;
}

.console__rail {
  display: flex;
  flex: 0 0 42px;
  flex-direction: column;
  gap: 7px;
  align-items: center;
  padding: 10px 0 9px;
  border-right: 1px solid rgba(255, 255, 255, 0.06);
  background: rgba(255, 255, 255, 0.016);
}

.rail-logo {
  display: inline-flex;
  margin-bottom: 3px;
}

.rail-item {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 7px;
  color: rgba(196, 217, 245, 0.34);
  font-size: 12px;
  transition:
    color 0.2s ease,
    background 0.2s ease;
}

.rail-item .anticon {
  font-size: 12px;
}

.rail-item.is-active {
  color: #fff;
  background: rgba(var(--primary-rgb, 22, 119, 255), 0.3);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.09),
    0 4px 10px -4px rgba(var(--primary-rgb, 22, 119, 255), 0.7);
}

.rail-avatar {
  display: grid;
  place-items: center;
  width: 21px;
  height: 21px;
  margin-top: auto;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 50%;
  background: linear-gradient(140deg, rgba(255, 255, 255, 0.24), rgba(255, 255, 255, 0.07));
  color: rgba(255, 255, 255, 0.86);
  font-size: 8.5px;
  font-weight: 600;
}

.console__main {
  flex: 1;
  min-width: 0;
  padding: 11px 12px 12px;
}

.console__head {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 9px;
}

.console__headline {
  display: flex;
  gap: 8px;
  align-items: center;
  min-width: 0;
}

.console__title {
  margin: 0;
  color: #f3f8ff;
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: 0.01em;
  line-height: 1.3;
  white-space: nowrap;
}

.console__live {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  color: #74dbb4;
  font-size: 8.5px;
  letter-spacing: 0.04em;
  white-space: nowrap;
}

.console__live > i {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: #34d399;
  box-shadow: 0 0 0 2.5px rgba(52, 211, 153, 0.16);
  animation: livePulse 2.4s ease-in-out infinite;
}

.console__range {
  display: inline-flex;
  flex: 0 0 auto;
  padding: 2px;
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 7px;
  background: rgba(255, 255, 255, 0.055);
}

.console__range span {
  padding: 1px 6px;
  border-radius: 5px;
  color: rgba(214, 228, 248, 0.45);
  font-size: 8.5px;
  line-height: 1.5;
  white-space: nowrap;
}

.console__range .is-active {
  color: #fff;
  background: rgba(255, 255, 255, 0.1);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.22);
}

/* ---------- KPI ---------- */
.kpis {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 7px;
}

.kpi {
  min-width: 0;
  padding: 8px 9px;
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 9px;
  background: linear-gradient(160deg, rgba(255, 255, 255, 0.065), rgba(255, 255, 255, 0.025));
}

.kpi__top {
  display: flex;
  gap: 4px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 3px;
}

.kpi__label {
  color: rgba(203, 221, 247, 0.52);
  font-size: 8.5px;
  letter-spacing: 0.03em;
  line-height: 1.4;
  white-space: nowrap;
}

.kpi__trend {
  display: inline-flex;
  gap: 1px;
  align-items: center;
  color: #62e0ad;
  font-family: var(--login-mono, 'SFMono-Regular', 'SF Mono', Menlo, Consolas, monospace);
  font-size: 8px;
  line-height: 1.4;
  white-space: nowrap;
}

.kpi__trend .anticon {
  font-size: 6px;
}

.kpi__value {
  color: #f7fbff;
  font-size: 15px;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  letter-spacing: -0.01em;
  line-height: 1.25;
  white-space: nowrap;
}

/* ---------- 图表行 ---------- */
.console__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 108px;
  gap: 7px;
  align-items: stretch;
  margin-top: 9px;
}

.console-panel {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 8px 10px 9px;
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 11px;
  background: linear-gradient(165deg, rgba(255, 255, 255, 0.05), rgba(255, 255, 255, 0.018));
  box-sizing: border-box;
}

.console-panel__head {
  display: flex;
  gap: 6px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 5px;
}

.console-panel__title {
  color: rgba(233, 242, 255, 0.82);
  font-size: 10px;
  font-weight: 500;
  letter-spacing: 0.02em;
  line-height: 1.5;
}

.console-panel__legend {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  color: rgba(196, 217, 245, 0.45);
  font-size: 8px;
  line-height: 1.5;
}

.console-panel__legend i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #5b9dff;
}

.chart__canvas {
  position: relative;
  flex: 1;
  min-height: 84px;
}

.chart__svg {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.chart__grid-line {
  stroke: rgba(255, 255, 255, 0.055);
  stroke-width: 1;
  vector-effect: non-scaling-stroke;
}

.chart__area {
  animation: chartArea 1s 0.55s ease-out both;
}

.chart__line {
  fill: none;
  stroke: url(#loginChartStroke);
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 600;
  stroke-dashoffset: 600;
  vector-effect: non-scaling-stroke;
  animation: chartDraw 1.8s 0.45s cubic-bezier(0.3, 0, 0.2, 1) forwards;
}

.chart__marker {
  position: absolute;
  z-index: 2;
  width: 8px;
  height: 8px;
  margin: -4px 0 0 -4px;
  border-radius: 50%;
  background: #fff;
  box-shadow:
    0 0 0 3px rgba(91, 157, 255, 0.35),
    0 0 16px 3px rgba(91, 157, 255, 0.8);
}

.chart__marker::after {
  position: absolute;
  inset: -3px;
  border: 1px solid rgba(120, 178, 255, 0.7);
  border-radius: 50%;
  content: '';
  animation: markerPulse 2.6s ease-out infinite;
}

.chart__tip {
  position: absolute;
  z-index: 3;
  display: flex;
  flex-direction: column;
  gap: 1px;
  align-items: center;
  padding: 4px 8px;
  border-radius: 7px;
  background: #f8fbff;
  box-shadow: 0 10px 22px -8px rgba(0, 0, 0, 0.6);
  color: #0f1c33;
  line-height: 1.25;
  white-space: nowrap;
  transform: translate(-50%, calc(-100% - 13px));
  animation: tipIn 0.6s 1.15s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.chart__tip::after {
  position: absolute;
  bottom: -3px;
  left: 50%;
  width: 7px;
  height: 7px;
  border-radius: 1px;
  background: #f8fbff;
  transform: translateX(-50%) rotate(45deg);
  content: '';
}

.chart__tip-day {
  position: relative;
  z-index: 1;
  color: #7b8798;
  font-size: 8px;
  line-height: 1.2;
}

.chart__tip-value {
  position: relative;
  z-index: 1;
  color: #0f1c33;
  font-size: 10px;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  line-height: 1.2;
}

.donut__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.donut__ring {
  position: relative;
  flex: 0 0 auto;
  width: 68px;
  height: 68px;
}

.donut__ring svg {
  display: block;
  width: 100%;
  height: 100%;
}

.donut__center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  align-items: center;
  justify-content: center;
}

.donut__center b {
  color: #f8fbff;
  font-size: 12.5px;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1;
}

.donut__center i {
  color: rgba(200, 220, 248, 0.5);
  font-size: 7.5px;
  font-style: normal;
  letter-spacing: 0.08em;
  line-height: 1.2;
}

.donut__legend {
  display: flex;
  flex-direction: column;
  gap: 1px;
  width: 100%;
  margin: 5px 0 0;
  padding: 0;
  list-style: none;
}

.donut__legend li {
  display: flex;
  gap: 4px;
  align-items: center;
  color: rgba(204, 222, 248, 0.55);
  font-size: 8.5px;
  line-height: 1.55;
  white-space: nowrap;
}

.donut__legend li > i {
  flex: 0 0 auto;
  width: 4px;
  height: 4px;
  border-radius: 50%;
}

.donut__legend li > b {
  margin-left: auto;
  color: rgba(240, 247, 255, 0.85);
  font-variant-numeric: tabular-nums;
  font-weight: 500;
}

/* ---------- 悬浮状态卡 ---------- */
.console-float {
  position: absolute;
  z-index: 3;
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 8px 11px 8px 8px;
  border-radius: 13px;
  background: rgba(250, 252, 255, 0.97);
  box-shadow:
    0 20px 44px -20px rgba(2, 8, 23, 0.85),
    0 3px 8px rgba(2, 8, 23, 0.25);
  backdrop-filter: blur(10px);
  animation: floatBob 7s ease-in-out infinite;
}

.console-float--rbac {
  top: -16px;
  right: -12px;
}

.console-float--order {
  bottom: -18px;
  left: -12px;
  animation-delay: -3.5s;
}

.console-float__icon {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 27px;
  height: 27px;
  border-radius: 8px;
  font-size: 13px;
}

.console-float__icon--green {
  color: #0f9f6e;
  background: #e6f8f0;
}

.console-float__icon--blue {
  color: var(--color-primary, #1677ff);
  background: rgba(var(--primary-rgb, 22, 119, 255), 0.1);
}

.console-float__text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.console-float__text strong {
  color: #13213a;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.01em;
  line-height: 1.25;
  white-space: nowrap;
}

.console-float__text small {
  color: #76859a;
  font-size: 8.5px;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.02em;
  line-height: 1.3;
  white-space: nowrap;
}

@keyframes chartDraw {
  to {
    stroke-dashoffset: 0;
  }
}

@keyframes chartArea {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

@keyframes tipIn {
  from {
    opacity: 0;
    transform: translate(-50%, calc(-100% - 4px)) scale(0.94);
  }

  to {
    opacity: 1;
    transform: translate(-50%, calc(-100% - 13px)) scale(1);
  }
}

@keyframes markerPulse {
  0% {
    opacity: 0.9;
    transform: scale(0.7);
  }

  70%,
  100% {
    opacity: 0;
    transform: scale(2);
  }
}

@keyframes livePulse {
  0%,
  100% {
    opacity: 1;
    box-shadow: 0 0 0 2.5px rgba(52, 211, 153, 0.18);
  }

  50% {
    opacity: 0.55;
    box-shadow: 0 0 0 4px rgba(52, 211, 153, 0.06);
  }
}

@keyframes floatBob {
  0%,
  100% {
    transform: translate3d(0, 0, 0);
  }

  50% {
    transform: translate3d(0, -5px, 0);
  }
}

@media (max-width: 1160px) {
  .console-float--order {
    display: none;
  }

  .console-float--rbac {
    right: -6px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .chart__area,
  .chart__tip,
  .console__live > i,
  .chart__marker::after,
  .console-float {
    animation: none;
    opacity: 1;
  }

  .chart__line {
    stroke-dashoffset: 0;
    animation: none;
  }

  .chart__tip {
    transform: translate(-50%, calc(-100% - 13px));
  }
}
</style>
