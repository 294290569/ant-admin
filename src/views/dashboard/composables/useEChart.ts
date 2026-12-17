import { onBeforeUnmount, onMounted, shallowRef, watch, type Ref } from 'vue'
import { init, type EChartsCoreOption, type EChartsType, type Payload } from 'echarts/core'
import '@/views/dashboard/utils/echarts'

/**
 * 管理单个 ECharts 实例的完整生命周期：
 * - 容器出现时初始化，容器移除 / 组件卸载时 dispose，避免实例与 DOM 引用泄漏；
 * - 通过 ResizeObserver + window resize 节流触发 `resize()`，适配侧边栏折叠、窗口缩放；
 * - 暴露 `setOption` / `dispatchAction`，业务组件无需直接持有实例。
 */
export function useEChart(container: Ref<HTMLElement | null>) {
  const chart = shallowRef<EChartsType | null>(null)

  let boundElement: HTMLElement | null = null
  let observer: ResizeObserver | null = null
  let frame = 0
  let disposed = false

  function resize(): void {
    if (!chart.value || disposed) return
    chart.value.resize()
  }

  function scheduleResize(): void {
    if (frame || typeof window === 'undefined') return
    frame = window.requestAnimationFrame(() => {
      frame = 0
      resize()
    })
  }

  function release(): void {
    if (frame && typeof window !== 'undefined') {
      window.cancelAnimationFrame(frame)
      frame = 0
    }
    observer?.disconnect()
    observer = null
    window.removeEventListener('resize', scheduleResize)
    if (chart.value) {
      chart.value.dispose()
      chart.value = null
    }
  }

  function attach(element: HTMLElement | null): void {
    if (element === boundElement) return
    release()
    boundElement = element
    if (!element || disposed) return
    chart.value = init(element, undefined, { renderer: 'canvas' })
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(scheduleResize)
      observer.observe(element)
    }
    window.addEventListener('resize', scheduleResize, { passive: true })
  }

  function setOption(option: EChartsCoreOption): void {
    if (!chart.value) return
    chart.value.setOption(option, { notMerge: true, lazyUpdate: false })
  }

  function dispatchAction(payload: Payload): void {
    chart.value?.dispatchAction(payload)
  }

  onMounted(() => {
    attach(container.value)
  })

  watch(
    container,
    (element) => {
      attach(element ?? null)
    },
    { flush: 'post' },
  )

  onBeforeUnmount(() => {
    disposed = true
    attach(null)
  })

  return { chart, setOption, dispatchAction, resize }
}
