/**
 * 控制台按需引入 ECharts：
 * 仅注册折线图、柱状图、饼图与所需组件，避免把整包 ECharts 打进页面 chunk。
 * 该模块只执行一次副作用注册，可被多个图表组件安全复用。
 */
import { use } from 'echarts/core'
import { BarChart, LineChart, PieChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

use([BarChart, LineChart, PieChart, GridComponent, TooltipComponent, CanvasRenderer])
