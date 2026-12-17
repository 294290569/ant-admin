<template>
  <div class="dash-skeleton" role="status" aria-live="polite" aria-busy="true">
    <span class="dash-skeleton__sr">正在加载工作台数据…</span>

    <div class="sk-kpis" aria-hidden="true">
      <div v-for="n in 4" :key="`kpi-${n}`" class="panel sk-card">
        <div class="sk-row">
          <span class="sk sk-icon" />
          <div class="sk-stack">
            <span class="sk sk-line sk-line--label" />
            <span class="sk sk-line sk-line--hint" />
          </div>
        </div>
        <span class="sk sk-value" />
        <div class="sk-row sk-row--foot">
          <span class="sk sk-line sk-line--foot" />
          <span class="sk sk-spark" />
        </div>
      </div>
    </div>

    <div class="sk-grid" aria-hidden="true">
      <div class="panel sk-panel sk-panel--8">
        <div class="sk-head">
          <div class="sk-stack">
            <span class="sk sk-line sk-line--title" />
            <span class="sk sk-line sk-line--sub" />
          </div>
          <span class="sk sk-pill" />
        </div>
        <span class="sk sk-chart" />
      </div>
      <div class="panel sk-panel sk-panel--4">
        <div class="sk-head">
          <div class="sk-stack">
            <span class="sk sk-line sk-line--title" />
            <span class="sk sk-line sk-line--sub" />
          </div>
        </div>
        <span class="sk sk-donut" />
        <div class="sk-legend">
          <span v-for="n in 4" :key="`legend-${n}`" class="sk sk-legend-item" />
        </div>
      </div>
    </div>

    <div class="sk-grid" aria-hidden="true">
      <div class="panel sk-panel sk-panel--4">
        <div class="sk-head">
          <div class="sk-stack">
            <span class="sk sk-line sk-line--title" />
            <span class="sk sk-line sk-line--sub" />
          </div>
        </div>
        <div v-for="n in 5" :key="`product-${n}`" class="sk-product">
          <span class="sk sk-thumb" />
          <div class="sk-stack sk-stack--grow">
            <span class="sk sk-line sk-line--row" />
            <span class="sk sk-line sk-line--sub" />
          </div>
        </div>
      </div>
      <div class="panel sk-panel sk-panel--8">
        <div class="sk-head">
          <div class="sk-stack">
            <span class="sk sk-line sk-line--title" />
            <span class="sk sk-line sk-line--sub" />
          </div>
          <span class="sk sk-pill sk-pill--sm" />
        </div>
        <div class="sk-table">
          <div v-for="n in 5" :key="`row-${n}`" class="sk-table-row">
            <span class="sk sk-cell sk-cell--wide" />
            <span class="sk sk-cell" />
            <span class="sk sk-cell sk-cell--wide" />
            <span class="sk sk-cell sk-cell--sm" />
            <span class="sk sk-cell sk-cell--sm" />
          </div>
        </div>
      </div>
    </div>

    <div class="sk-grid" aria-hidden="true">
      <div class="panel sk-panel sk-panel--8">
        <div class="sk-head">
          <div class="sk-stack">
            <span class="sk sk-line sk-line--title" />
            <span class="sk sk-line sk-line--sub" />
          </div>
        </div>
        <span class="sk sk-progress" />
        <div v-for="n in 4" :key="`todo-${n}`" class="sk-todo">
          <span class="sk sk-check" />
          <div class="sk-stack sk-stack--grow">
            <span class="sk sk-line sk-line--row" />
            <span class="sk sk-line sk-line--sub" />
          </div>
        </div>
      </div>
      <div class="panel sk-panel sk-panel--4">
        <div class="sk-head">
          <div class="sk-stack">
            <span class="sk sk-line sk-line--title" />
            <span class="sk sk-line sk-line--sub" />
          </div>
        </div>
        <div class="sk-actions">
          <span v-for="n in 4" :key="`action-${n}`" class="sk sk-action" />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="less">
.dash-skeleton {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.dash-skeleton__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}

.sk-kpis {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}

.sk-grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 18px;
}

.sk-panel {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 20px 22px;
}

.sk-panel--8 {
  grid-column: span 8;
}

.sk-panel--4 {
  grid-column: span 4;
}

.sk-card {
  display: flex;
  flex-direction: column;
  gap: 13px;
  min-height: 148px;
  padding: 17px 18px 15px;
}

.sk-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.sk-row--foot {
  justify-content: space-between;
  margin-top: auto;
  gap: 10px;
}

.sk-stack {
  display: flex;
  flex: 0 1 auto;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.sk-stack--grow {
  flex: 1;
}

.sk-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.sk {
  position: relative;
  display: block;
  overflow: hidden;
  border-radius: 8px;
  background: #edf0f4;
}

.sk::after {
  position: absolute;
  inset: 0;
  background: linear-gradient(100deg, transparent 20%, rgba(255, 255, 255, 0.72) 50%, transparent 80%);
  content: '';
  transform: translateX(-100%);
  animation: sk-sweep 1.5s ease-in-out infinite;
}

@keyframes sk-sweep {
  100% {
    transform: translateX(100%);
  }
}

.sk-icon {
  flex: 0 0 auto;
  width: 36px;
  height: 36px;
  border-radius: 11px;
}

.sk-line {
  height: 10px;
  border-radius: 5px;
}

.sk-line--label {
  width: 70px;
  height: 11px;
}

.sk-line--hint {
  width: 96px;
  height: 8px;
}

.sk-line--foot {
  width: 92px;
  height: 9px;
}

.sk-line--title {
  width: 104px;
  height: 14px;
  border-radius: 6px;
}

.sk-line--sub {
  width: 150px;
  max-width: 100%;
  height: 9px;
}

.sk-line--row {
  width: 72%;
  height: 10px;
}

.sk-value {
  width: 136px;
  max-width: 80%;
  height: 27px;
  border-radius: 8px;
}

.sk-spark {
  flex: 0 0 auto;
  width: 78px;
  height: 30px;
}

.sk-pill {
  flex: 0 0 auto;
  width: 132px;
  height: 29px;
  border-radius: 9px;
}

.sk-pill--sm {
  width: 70px;
  height: 20px;
  border-radius: 7px;
}

.sk-chart {
  flex: 1;
  width: 100%;
  min-height: 292px;
  margin-top: 16px;
  border-radius: 12px;
}

.sk-donut {
  width: 178px;
  height: 178px;
  margin: 16px auto 14px;
  border-radius: 50%;
}

.sk-legend {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.sk-legend-item {
  height: 46px;
  border-radius: 10px;
}

.sk-product {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 0;
}

.sk-product:first-of-type {
  margin-top: 2px;
}

.sk-thumb {
  flex: 0 0 auto;
  width: 34px;
  height: 34px;
  border-radius: 10px;
}

.sk-table {
  margin-top: 10px;
}

.sk-table-row {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 15px 0;
  border-top: 1px solid #f4f6f9;
}

.sk-table-row:first-child {
  border-top: none;
}

.sk-cell {
  flex: 1;
  height: 11px;
}

.sk-cell--wide {
  flex: 1.35;
}

.sk-cell--sm {
  flex: 0.7;
}

.sk-progress {
  width: 100%;
  height: 6px;
  margin: 12px 0 4px;
  border-radius: 999px;
}

.sk-todo {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 11px 0;
}

.sk-check {
  flex: 0 0 auto;
  width: 16px;
  height: 16px;
  margin-top: 2px;
  border-radius: 5px;
}

.sk-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-top: 16px;
}

.sk-action {
  height: 92px;
  border-radius: 12px;
}

@media (max-width: 1340px) {
  .sk-panel--8,
  .sk-panel--4 {
    grid-column: span 12;
  }

  .sk-legend {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 1240px) {
  .sk-kpis {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 767px) {
  .dash-skeleton {
    gap: 14px;
  }

  .sk-grid {
    gap: 14px;
  }

  .sk-panel {
    padding: 16px;
  }

  .sk-chart {
    min-height: 250px;
  }
}

@media (max-width: 560px) {
  .sk-kpis {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }

  .sk-card {
    min-height: 136px;
    padding: 14px 15px 12px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sk::after {
    animation: none;
  }
}
</style>
